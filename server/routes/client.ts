import { Router, type NextFunction, type Request, type Response } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { getDb } from '../db/database.ts';
import { AuthedRequest, requireAuth, requireRole } from '../middleware/auth.ts';
import { dispatchNotification } from '../services/realtime.ts';

const router = Router();
router.use(requireAuth, requireRole('CLIENT'));

const wrap =
  (fn: (req: AuthedRequest, res: Response, next: NextFunction) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) => {
    fn(req as AuthedRequest, res, next).catch(next);
  };

router.get(
  '/overview',
  wrap(async (req, res) => {
    const db = getDb();
    const uid = req.user!.id;

    const [
      rawBookings,
      rawFavorites,
      rawPayments,
      rawReviews,
      rawMessages,
      experiences,
      establishments,
      users,
    ] = await Promise.all([
      db.bookings.find({ customer_id: uid }, { sort: { date_iso: -1, created_at: -1 } }),
      db.favorites.find({ user_id: uid }),
      db.payments.find({ customer_id: uid }, { sort: { created_at: -1 } }),
      db.reviews.find({ customer_id: uid }, { sort: { created_at: -1 } }),
      db.messages.find({ $or: [{ sender_id: uid }, { recipient_id: uid }] }, { sort: { created_at: -1 } }),
      db.experiences.find({}),
      db.establishments.find({}),
      db.users.find({}),
    ]);

    const expMap = new Map(experiences.map((e) => [e.id, e]));
    const estMap = new Map(establishments.map((e) => [e.id, e]));
    const userMap = new Map(users.map((u) => [u.id, u]));
    const reviewByBooking = new Map(rawReviews.map((r) => [r.booking_id, r.id]));
    const bookingMap = new Map(rawBookings.map((b) => [b.id, b]));

    const bookings = rawBookings.map((b) => {
      const exp = expMap.get(b.experience_id);
      const est = estMap.get(b.establishment_id);
      return {
        ...b,
        experience_title: exp?.title || '',
        experience_slug: exp?.slug || '',
        cover_url: exp?.cover_url || '',
        duration_minutes: exp?.duration_minutes || 90,
        establishment_name: est?.name || '',
        location_city: est?.location_city || '',
        establishment_slug: est?.slug || '',
        review_id: reviewByBooking.get(b.id) || null,
      };
    });

    const favorites = rawFavorites
      .map((f) => expMap.get(f.experience_id))
      .filter((e): e is NonNullable<typeof e> => Boolean(e))
      .map((e) => {
        const est = estMap.get(e.establishment_id);
        return {
          id: e.id,
          slug: e.slug,
          title: e.title,
          category: e.category,
          species: e.species,
          price_cents: e.price_cents,
          duration_minutes: e.duration_minutes,
          cover_url: e.cover_url,
          rating_avg: e.rating_avg,
          establishment_name: est?.name || '',
          location_city: est?.location_city || '',
        };
      });

    const payments = rawPayments.map((p) => {
      const b = bookingMap.get(p.booking_id);
      const exp = b ? expMap.get(b.experience_id) : undefined;
      return {
        ...p,
        reference_code: b?.reference_code || '',
        experience_title: exp?.title || '',
      };
    });

    const reviews = rawReviews.map((r) => ({
      ...r,
      experience_title: expMap.get(r.experience_id)?.title || '',
    }));

    const messages = rawMessages.map((m) => {
      const sender = userMap.get(m.sender_id);
      return {
        ...m,
        sender_name: sender?.name || 'Utilisateur',
        sender_role: sender?.role || 'CLIENT',
      };
    });

    res.json({ bookings, favorites, payments, reviews, messages });
  })
);

router.get(
  '/bookings/:id',
  wrap(async (req, res) => {
    const db = getDb();
    const uid = req.user!.id;
    const b = await db.bookings.findOne({ id: req.params.id, customer_id: uid });
    if (!b) {
      res.status(404).json({ error: 'Réservation introuvable' });
      return;
    }

    const [exp, est, review] = await Promise.all([
      db.experiences.findOne({ id: b.experience_id }),
      db.establishments.findOne({ id: b.establishment_id }),
      db.reviews.findOne({ booking_id: b.id }),
    ]);

    res.json({
      booking: {
        ...b,
        experience_title: exp?.title || '',
        experience_slug: exp?.slug || '',
        cover_url: exp?.cover_url || '',
        duration_minutes: exp?.duration_minutes || 90,
        safety_requirements: exp?.safety_requirements || '',
        participation_conditions: exp?.participation_conditions || '',
        welfare_notes: exp?.welfare_notes || '',
        establishment_name: est?.name || '',
        establishment_slug: est?.slug || '',
        location_city: est?.location_city || '',
        address: est?.address || '',
        contact_email: est?.contact_email || '',
        contact_phone: est?.contact_phone || '',
        review_id: review?.id || null,
      },
    });
  })
);

router.post(
  '/favorites/:experienceId',
  wrap(async (req, res) => {
    const db = getDb();
    const uid = req.user!.id;
    const expId = req.params.experienceId;
    const existing = await db.favorites.findOne({ user_id: uid, experience_id: expId });
    if (existing) {
      await db.favorites.deleteOne({ user_id: uid, experience_id: expId });
      res.json({ isFavorite: false });
      return;
    }
    await db.favorites.insertOne({
      id: `fav-${uid}-${expId}`,
      user_id: uid,
      experience_id: expId,
      created_at: new Date().toISOString(),
    });
    res.json({ isFavorite: true });
  })
);

router.post(
  '/messages',
  wrap(async (req, res) => {
    const schema = z.object({
      bookingId: z.string().min(1),
      body: z.string().trim().min(2).max(1500),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Message requis' });
      return;
    }

    const db = getDb();
    const booking = await db.bookings.findOne({ id: parsed.data.bookingId, customer_id: req.user!.id });
    if (!booking) {
      res.status(404).json({ error: 'Réservation introuvable' });
      return;
    }

    const locateurUser = await db.users.findOne({ organization_id: booking.organization_id, role: 'LOCATEUR' });
    const recipientId = locateurUser?.id || req.user!.id;
    const msgId = crypto.randomUUID();
    await db.messages.insertOne({
      id: msgId,
      booking_id: booking.id,
      organization_id: booking.organization_id,
      sender_id: req.user!.id,
      recipient_id: recipientId,
      body: parsed.data.body,
      created_at: new Date().toISOString(),
    });

    await dispatchNotification({
      userId: recipientId,
      category: 'BOOKING',
      title: `Nouveau message · ${booking.reference_code}`,
      message: `${req.user!.name} : ${parsed.data.body.slice(0, 80)}`,
      link: '/dashboard/bookings',
    });

    res.status(201).json({ ok: true, id: msgId });
  })
);

export default router;
