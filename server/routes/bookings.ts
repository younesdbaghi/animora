import { Router, type NextFunction, type Request, type Response } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { getDb, type BookingDoc } from '../db/database.ts';
import { AuthedRequest, requireAuth, requireRole, writeAuditLog } from '../middleware/auth.ts';
import { dispatchNotification } from '../services/realtime.ts';

const router = Router();
export const STRIPE_LOCKED = true;

const wrap =
  (fn: (req: AuthedRequest, res: Response, next: NextFunction) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) => {
    fn(req as AuthedRequest, res, next).catch(next);
  };

async function releaseExpiredHolds(): Promise<void> {
  const db = getDb();
  const nowIso = new Date().toISOString();
  const expired = await db.bookings.find({
    status: 'DRAFT',
    hold_expires_at: { $ne: null, $lt: nowIso },
  });

  for (const b of expired) {
    await db.bookings.updateOne(
      { id: b.id, status: 'DRAFT' },
      { $set: { status: 'CANCELLED', rejection_reason: 'Maintien expiré', updated_at: nowIso } }
    );
    await db.releaseAvailabilitySlot(b.experience_id, b.date_iso, b.slot_time, b.participants_count);
  }
}

const createBookingSchema = z.object({
  experienceId: z.string().min(1),
  dateIso: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  slotTime: z.string().min(4).max(10),
  participants: z
    .array(
      z.object({
        name: z.string().trim().min(2).max(100),
        age: z.number().int().min(1).max(120),
      })
    )
    .min(1),
  acceptedWelfareTerms: z.literal(true),
  customerNotes: z.string().max(600).optional().default(''),
  checkoutMode: z.enum(['HOLD', 'TEST_CHECKOUT']).optional().default('HOLD'),
});

// Strictly CLIENT role can create bookings
router.post(
  '/',
  requireAuth,
  requireRole('CLIENT'),
  wrap(async (req, res) => {
    const parsed = createBookingSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Données de réservation invalides ou charte de bien-être non acceptée',
        details: parsed.error.flatten(),
      });
      return;
    }

    await releaseExpiredHolds();

    const db = getDb();
    const { experienceId, dateIso, slotTime, participants, customerNotes } = parsed.data;
    const user = req.user!;

    const exp = await db.experiences.findOne({ id: experienceId, status: 'PUBLISHED' });
    if (!exp) {
      res.status(404).json({ error: 'Expérience introuvable ou indisponible' });
      return;
    }

    const est = await db.establishments.findOne({ id: exp.establishment_id, status: 'ACTIVE' });
    const org = await db.organizations.findOne({ id: exp.organization_id });
    if (!est || !org) {
      res.status(404).json({ error: 'Expérience introuvable ou indisponible' });
      return;
    }

    if (participants.length > exp.max_participants) {
      res.status(400).json({ error: `Maximum ${exp.max_participants} participants autorisés pour cette expérience.` });
      return;
    }

    const underage = participants.find((p) => p.age < exp.min_age);
    if (underage) {
      res.status(400).json({
        error: `Le participant « ${underage.name} » n'atteint pas l'âge minimum de ${exp.min_age} ans.`,
      });
      return;
    }

    // Verify Animal Welfare Availability
    let animalIds: string[] = [];
    try {
      animalIds = JSON.parse(exp.animal_ids_json || '[]');
    } catch {
      animalIds = [];
    }

    if (animalIds.length > 0) {
      const animals = await db.animals.find({ id: { $in: animalIds } });
      const availableAnimals = animals.filter((a) => {
        if (a.archived) return false;
        if (a.welfare_status === 'MEDICAL_HOLD' || a.welfare_status === 'RETIRED') return false;
        if (a.welfare_status === 'RESTING' && (!a.rest_until || a.rest_until >= dateIso)) return false;
        return true;
      });

      if (availableAnimals.length === 0) {
        res.status(409).json({
          error:
            'Réservation bloquée par le protocole de bien-être animal : les animaux associés sont en repos ou sous suivi vétérinaire à cette date.',
        });
        return;
      }
    }

    const duplicate = await db.bookings.findOne({
      customer_id: user.id,
      experience_id: experienceId,
      date_iso: dateIso,
      slot_time: slotTime,
      status: { $in: ['DRAFT', 'PENDING', 'CONFIRMED', 'PAID'] },
    });
    if (duplicate) {
      res.status(409).json({ error: 'Vous avez déjà une réservation active sur ce créneau exact.' });
      return;
    }

    // Atomic slot reservation
    const reserveResult = await db.reserveAvailabilitySlot(experienceId, dateIso, slotTime, participants.length);
    if (!reserveResult.ok) {
      if (reserveResult.reason === 'NOT_FOUND') {
        res.status(404).json({ error: 'Le créneau sélectionné n’est pas planifié.' });
        return;
      }
      if (reserveResult.reason === 'BLOCKED') {
        res.status(409).json({ error: `Créneau bloqué : ${reserveResult.slot?.blocked_reason}` });
        return;
      }
      res.status(409).json({ error: 'Capacité restante insuffisante pour ce créneau (double réservation évitée).' });
      return;
    }

    const bookingId = crypto.randomUUID();
    const refCode = `ANM-${new Date().getFullYear()}-${crypto.randomInt(1000, 9999)}`;
    const nowIso = new Date().toISOString();
    const unitPriceCents = exp.price_cents;
    const totalCents = unitPriceCents * participants.length;
    const commissionBps = org.commission_bps || 1200;
    const commissionCents = Math.round((totalCents * commissionBps) / 10000);
    const holdExpiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    const booking: BookingDoc = {
      id: bookingId,
      reference_code: refCode,
      organization_id: exp.organization_id,
      establishment_id: exp.establishment_id,
      experience_id: experienceId,
      customer_id: user.id,
      date_iso: dateIso,
      slot_time: slotTime,
      participants_count: participants.length,
      participants_json: JSON.stringify(participants),
      animal_ids_json: JSON.stringify(animalIds),
      unit_price_cents: unitPriceCents,
      total_cents: totalCents,
      commission_cents: commissionCents,
      status: 'PENDING',
      payment_status: 'UNPAID',
      payment_mode: 'STRIPE_LOCKED',
      hold_expires_at: holdExpiresAt,
      accepted_welfare_terms: 1,
      customer_notes: customerNotes,
      rejection_reason: null,
      created_at: nowIso,
      updated_at: nowIso,
    };

    try {
      await db.bookings.insertOne(booking);
    } catch (err) {
      await db.releaseAvailabilitySlot(experienceId, dateIso, slotTime, participants.length);
      throw err;
    }

    await writeAuditLog({
      actorId: user.id,
      actorRole: user.role,
      organizationId: exp.organization_id,
      action: 'BOOKING_CREATED',
      targetType: 'BOOKING',
      targetId: bookingId,
      details: { refCode, dateIso, slotTime, participantsCount: participants.length, stripeLocked: true },
    });

    await dispatchNotification({
      userId: user.id,
      category: 'BOOKING',
      title: `Demande enregistrée · ${refCode}`,
      message: `Votre demande pour ${exp.title} le ${dateIso} à ${slotTime} attend confirmation du Locateur.`,
      link: `/dashboard/bookings/${bookingId}`,
    });

    await dispatchNotification({
      organizationId: exp.organization_id,
      targetRole: 'LOCATEUR',
      category: 'BOOKING',
      title: `Nouvelle réservation · ${refCode}`,
      message: `${user.name} souhaite réserver ${participants.length} place(s) pour ${exp.title} le ${dateIso}.`,
      link: `/dashboard/bookings/${bookingId}`,
    });

    res.status(201).json({
      booking,
      stripeLocked: STRIPE_LOCKED,
      stripeConfigured: false,
      notice:
        'Créneau réservé côté serveur. Le paiement Stripe est volontairement bloqué : votre demande est transmise au sanctuaire sans débit en ligne.',
    });
  })
);

// Stripe intentionally locked on platform
router.post('/:id/checkout', requireAuth, requireRole('CLIENT'), (_req, res) => {
  res.status(423).json({
    locked: true,
    mode: 'STRIPE_LOCKED',
    stripeConfigured: false,
    error:
      'Le paiement en ligne Stripe est volontairement bloqué sur cette plateforme. La réservation reste maintenue sans débit bancaire jusqu’à confirmation directe avec le sanctuaire.',
  });
});

router.post('/webhook/stripe', (_req, res) => {
  res.status(423).json({
    locked: true,
    error: 'Webhooks Stripe désactivés : le module Stripe est volontairement bloqué.',
  });
});

async function cancelBookingLogic(booking: BookingDoc, reason: string | undefined) {
  const db = getDb();
  const nowIso = new Date().toISOString();
  await db.bookings.updateOne(
    { id: booking.id },
    {
      $set: {
        status: 'CANCELLED',
        rejection_reason: reason || 'Annulée à la demande',
        updated_at: nowIso,
      },
    }
  );
  await db.releaseAvailabilitySlot(booking.experience_id, booking.date_iso, booking.slot_time, booking.participants_count);

  await dispatchNotification({
    userId: booking.customer_id,
    organizationId: booking.organization_id,
    category: 'BOOKING',
    title: `Réservation annulée · ${booking.reference_code}`,
    message: reason || 'La réservation a été annulée et la capacité du créneau libérée.',
    link: '/dashboard/bookings',
  });
}

router.post(
  '/:id/cancel',
  requireAuth,
  wrap(async (req, res) => {
    const db = getDb();
    const booking = await db.bookings.findOne({ id: req.params.id });
    if (!booking) {
      res.status(404).json({ error: 'Réservation introuvable' });
      return;
    }

    const user = req.user!;
    const isClientOwner = user.role === 'CLIENT' && booking.customer_id === user.id;
    const isOrgLocateur = user.role === 'LOCATEUR' && user.organizationId === booking.organization_id;
    if (!isClientOwner && !isOrgLocateur) {
      res.status(403).json({ error: 'Accès interdit' });
      return;
    }
    if (['CANCELLED', 'COMPLETED', 'REFUNDED'].includes(booking.status)) {
      res.status(400).json({ error: `Impossible d’annuler une réservation au statut ${booking.status}` });
      return;
    }

    const reason = typeof req.body?.reason === 'string' ? req.body.reason : undefined;
    await cancelBookingLogic(booking, reason);
    res.json({ ok: true, status: 'CANCELLED' });
  })
);

router.patch(
  '/:id/status',
  requireAuth,
  wrap(async (req, res) => {
    const schema = z.object({
      action: z.enum(['CONFIRM', 'REJECT', 'COMPLETE', 'CANCEL', 'RESCHEDULE']),
      reason: z.string().max(400).optional(),
      newDateIso: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
      newSlotTime: z.string().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Action de statut invalide' });
      return;
    }

    const db = getDb();
    const booking = await db.bookings.findOne({ id: req.params.id });
    if (!booking) {
      res.status(404).json({ error: 'Réservation introuvable' });
      return;
    }

    const user = req.user!;
    const isClientOwner = user.role === 'CLIENT' && booking.customer_id === user.id;
    const isOrgLocateur = user.role === 'LOCATEUR' && user.organizationId === booking.organization_id;
    const { action, reason, newDateIso, newSlotTime } = parsed.data;
    const nowIso = new Date().toISOString();

    if (action === 'CANCEL') {
      if (!isClientOwner && !isOrgLocateur) {
        res.status(403).json({ error: 'Accès interdit' });
        return;
      }
      if (['CANCELLED', 'COMPLETED', 'REFUNDED'].includes(booking.status)) {
        res.status(400).json({ error: `Impossible d’annuler une réservation au statut ${booking.status}` });
        return;
      }
      await cancelBookingLogic(booking, reason);
      res.json({ ok: true, status: 'CANCELLED' });
      return;
    }

    if (!isOrgLocateur) {
      res.status(403).json({ error: 'Seul le Locateur propriétaire peut effectuer cette action' });
      return;
    }

    if (action === 'CONFIRM') {
      await db.bookings.updateOne(
        { id: booking.id },
        { $set: { status: 'CONFIRMED', hold_expires_at: null, updated_at: nowIso } }
      );
      await dispatchNotification({
        userId: booking.customer_id,
        category: 'BOOKING',
        title: `Réservation confirmée · ${booking.reference_code}`,
        message: `Votre session du ${booking.date_iso} à ${booking.slot_time} a été confirmée.`,
        link: `/dashboard/bookings/${booking.id}`,
      });
      res.json({ ok: true, status: 'CONFIRMED' });
      return;
    }

    if (action === 'REJECT') {
      if (!reason || reason.trim().length < 3) {
        res.status(400).json({ error: 'Un motif de refus est requis' });
        return;
      }
      await db.bookings.updateOne(
        { id: booking.id },
        { $set: { status: 'REJECTED', rejection_reason: reason.trim(), updated_at: nowIso } }
      );
      await db.releaseAvailabilitySlot(booking.experience_id, booking.date_iso, booking.slot_time, booking.participants_count);
      await dispatchNotification({
        userId: booking.customer_id,
        category: 'BOOKING',
        title: `Réservation refusée · ${booking.reference_code}`,
        message: reason.trim(),
        link: `/dashboard/bookings/${booking.id}`,
      });
      res.json({ ok: true, status: 'REJECTED' });
      return;
    }

    if (action === 'COMPLETE') {
      await db.bookings.updateOne({ id: booking.id }, { $set: { status: 'COMPLETED', updated_at: nowIso } });
      await dispatchNotification({
        userId: booking.customer_id,
        category: 'BOOKING',
        title: `Expérience terminée · ${booking.reference_code}`,
        message: 'Merci pour votre visite ! Vous pouvez désormais publier un avis vérifié.',
        link: `/dashboard/bookings/${booking.id}`,
      });
      res.json({ ok: true, status: 'COMPLETED' });
      return;
    }

    if (action === 'RESCHEDULE') {
      if (!newDateIso || !newSlotTime) {
        res.status(400).json({ error: 'Date et créneau requis' });
        return;
      }
      const resTarget = await db.reserveAvailabilitySlot(
        booking.experience_id,
        newDateIso,
        newSlotTime,
        booking.participants_count
      );
      if (!resTarget.ok) {
        res.status(409).json({ error: 'Le créneau cible est complet ou indisponible' });
        return;
      }
      await db.releaseAvailabilitySlot(booking.experience_id, booking.date_iso, booking.slot_time, booking.participants_count);
      await db.bookings.updateOne(
        { id: booking.id },
        { $set: { date_iso: newDateIso, slot_time: newSlotTime, updated_at: nowIso } }
      );
      await dispatchNotification({
        userId: booking.customer_id,
        category: 'BOOKING',
        title: `Réservation déplacée · ${booking.reference_code}`,
        message: `Déplacée au ${newDateIso} à ${newSlotTime}.`,
        link: `/dashboard/bookings/${booking.id}`,
      });
      res.json({ ok: true, dateIso: newDateIso, slotTime: newSlotTime });
    }
  })
);

router.post(
  '/:id/review',
  requireAuth,
  requireRole('CLIENT'),
  wrap(async (req, res) => {
    const schema = z.object({
      rating: z.number().int().min(1).max(5),
      title: z.string().trim().min(3).max(120),
      comment: z.string().trim().min(10).max(1000),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Note (1-5), titre et commentaire requis' });
      return;
    }

    const db = getDb();
    const booking = await db.bookings.findOne({ id: req.params.id });
    if (!booking || booking.customer_id !== req.user!.id) {
      res.status(404).json({ error: 'Réservation introuvable' });
      return;
    }
    if (booking.status !== 'COMPLETED') {
      res.status(400).json({ error: 'Un avis ne peut être publié qu’après une expérience terminée' });
      return;
    }

    const existing = await db.reviews.findOne({ booking_id: booking.id });
    if (existing) {
      res.status(409).json({ error: 'Un avis a déjà été déposé pour cette réservation' });
      return;
    }

    const reviewId = crypto.randomUUID();
    const nowIso = new Date().toISOString();
    await db.reviews.insertOne({
      id: reviewId,
      booking_id: booking.id,
      experience_id: booking.experience_id,
      establishment_id: booking.establishment_id,
      customer_id: req.user!.id,
      rating: parsed.data.rating,
      title: parsed.data.title,
      comment: parsed.data.comment,
      verified: 1,
      created_at: nowIso,
    });

    const expReviews = await db.reviews.find({ experience_id: booking.experience_id });
    const expAvg = expReviews.reduce((s, r) => s + r.rating, 0) / Math.max(1, expReviews.length);
    await db.experiences.updateOne(
      { id: booking.experience_id },
      { $set: { rating_avg: Number(expAvg.toFixed(2)), review_count: expReviews.length } }
    );

    const estReviews = await db.reviews.find({ establishment_id: booking.establishment_id });
    const estAvg = estReviews.reduce((s, r) => s + r.rating, 0) / Math.max(1, estReviews.length);
    await db.establishments.updateOne(
      { id: booking.establishment_id },
      { $set: { rating_avg: Number(estAvg.toFixed(2)), review_count: estReviews.length } }
    );

    res.status(201).json({ ok: true, id: reviewId });
  })
);

export default router;
