import { Router, type NextFunction, type Request, type Response } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { getDb, type AvailabilityDoc } from '../db/database.ts';
import {
  AuthedRequest,
  enforceTenantIsolation,
  requireAuth,
  requireRole,
  writeAuditLog,
} from '../middleware/auth.ts';

const router = Router();
router.use(requireAuth, requireRole('LOCATEUR'), enforceTenantIsolation);

const wrap =
  (fn: (req: AuthedRequest, res: Response, next: NextFunction) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) => {
    fn(req as AuthedRequest, res, next).catch(next);
  };

function getScopedOrgId(req: AuthedRequest): string {
  return req.user!.organizationId!;
}

// 1. Overview & KPIs
router.get(
  '/overview',
  wrap(async (req, res) => {
    const db = getDb();
    const orgId = getScopedOrgId(req);

    const [payments, bookings, experiences, animals, establishments, users] = await Promise.all([
      db.payments.find({ organization_id: orgId, status: 'SUCCEEDED' }),
      db.bookings.find({ organization_id: orgId }),
      db.experiences.find({ organization_id: orgId }),
      db.animals.find({ organization_id: orgId, archived: 0 }),
      db.establishments.find({ organization_id: orgId, status: 'ACTIVE' }),
      db.users.find({}),
    ]);

    const estIds = establishments.map((e) => e.id);
    const reviews = estIds.length > 0 ? await db.reviews.find({ establishment_id: { $in: estIds } }) : [];

    const grossRevenueCents = payments.reduce((s, p) => s + p.amount_cents, 0);
    const netRevenueCents = payments.reduce((s, p) => s + p.net_cents, 0);
    const bookingsCount = bookings.length;
    const pendingCount = bookings.filter((b) => b.status === 'PENDING').length;
    const activeExperiences = experiences.filter((e) => e.status === 'PUBLISHED').length;
    const availableAnimals = animals.filter((a) => a.welfare_status === 'AVAILABLE').length;
    const restingAnimals = animals.filter(
      (a) => a.welfare_status === 'RESTING' || a.welfare_status === 'MEDICAL_HOLD'
    ).length;

    const avgReview = reviews.length > 0 ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;

    const expMap = new Map(experiences.map((e) => [e.id, e]));
    const userMap = new Map(users.map((u) => [u.id, u]));

    const upcomingActivities = bookings
      .filter((b) => ['PENDING', 'CONFIRMED', 'PAID'].includes(b.status))
      .sort((a, b) => a.date_iso.localeCompare(b.date_iso) || a.slot_time.localeCompare(b.slot_time))
      .slice(0, 10)
      .map((b) => ({
        id: b.id,
        reference_code: b.reference_code,
        date_iso: b.date_iso,
        slot_time: b.slot_time,
        participants_count: b.participants_count,
        status: b.status,
        experience_title: expMap.get(b.experience_id)?.title || '',
        customer_name: userMap.get(b.customer_id)?.name || 'Client',
      }));

    const byDateMap = new Map<string, { date: string; totalCents: number; bookingsCount: number }>();
    for (const b of bookings) {
      if (!['CONFIRMED', 'PAID', 'COMPLETED'].includes(b.status)) continue;
      const cur = byDateMap.get(b.date_iso) || { date: b.date_iso, totalCents: 0, bookingsCount: 0 };
      cur.totalCents += b.total_cents;
      cur.bookingsCount += 1;
      byDateMap.set(b.date_iso, cur);
    }
    const revenueByDate = Array.from(byDateMap.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 14);

    res.json({
      metrics: {
        grossRevenueCents,
        netRevenueCents,
        bookingsCount,
        pendingCount,
        activeExperiences,
        establishmentsCount: establishments.length,
        totalAnimals: animals.length,
        availableAnimals,
        restingAnimals,
        reviewsCount: reviews.length,
        averageRating: Number(avgReview.toFixed(2)),
      },
      upcomingActivities,
      revenueByDate,
    });
  })
);

// 2. Establishments (Create & Edit)
router.get(
  '/establishments',
  wrap(async (req, res) => {
    const db = getDb();
    const orgId = getScopedOrgId(req);
    const [establishments, organization] = await Promise.all([
      db.establishments.find({ organization_id: orgId }, { sort: { created_at: -1 } }),
      db.organizations.findOne({ id: orgId }),
    ]);
    res.json({ organization, establishments });
  })
);

const estSchema = z.object({
  name: z.string().trim().min(2).max(120),
  tagline: z.string().trim().min(4).max(200),
  description: z.string().trim().min(10).max(2000),
  category: z.string().trim().min(2).max(80).default('Equestrian Sanctuary'),
  locationCity: z.string().trim().min(2).max(80),
  locationRegion: z.string().trim().min(2).max(80).default('France'),
  address: z.string().trim().min(4).max(200),
  openingHours: z.string().trim().min(3).max(120),
  contactEmail: z.string().trim().email(),
  contactPhone: z.string().trim().max(40).default(''),
  welfareCharter: z.string().trim().min(10).max(1000),
  coverUrl: z.string().optional(),
});

router.post(
  '/establishments',
  wrap(async (req, res) => {
    const parsed = estSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Informations établissement invalides', details: parsed.error.flatten() });
      return;
    }

    const db = getDb();
    const orgId = getScopedOrgId(req);
    const id = crypto.randomUUID();
    const slug = `${parsed.data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${id.slice(0, 6)}`;
    const cover =
      parsed.data.coverUrl && parsed.data.coverUrl.startsWith('/')
        ? parsed.data.coverUrl
        : '/src/assets/images/sanctuary_alpine_pasture_wide_1795177016227.jpg';

    await db.establishments.insertOne({
      id,
      organization_id: orgId,
      name: parsed.data.name,
      slug,
      tagline: parsed.data.tagline,
      description: parsed.data.description,
      category: parsed.data.category,
      location_city: parsed.data.locationCity,
      location_region: parsed.data.locationRegion,
      location_country: 'France',
      address: parsed.data.address,
      latitude: 46.2,
      longitude: 2.2,
      logo_url: '/assets/aistudio/image_ee91f9ef.png',
      cover_url: cover,
      gallery_json: JSON.stringify([cover]),
      opening_hours: parsed.data.openingHours,
      contact_email: parsed.data.contactEmail,
      contact_phone: parsed.data.contactPhone,
      welfare_charter: parsed.data.welfareCharter,
      verification_status: 'VERIFIED',
      verified_badge: 1,
      documents_json: '[]',
      rating_avg: 0,
      review_count: 0,
      status: 'ACTIVE',
      is_demo: 0,
      created_at: new Date().toISOString(),
    });

    await writeAuditLog({
      actorId: req.user!.id,
      actorRole: 'LOCATEUR',
      organizationId: orgId,
      action: 'ESTABLISHMENT_CREATED',
      targetType: 'ESTABLISHMENT',
      targetId: id,
    });

    res.status(201).json({ ok: true, id, slug });
  })
);

router.patch(
  '/establishments/:id',
  wrap(async (req, res) => {
    const parsed = estSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Informations établissement invalides' });
      return;
    }

    const db = getDb();
    const orgId = getScopedOrgId(req);
    const existing = await db.establishments.findOne({ id: req.params.id, organization_id: orgId });
    if (!existing) {
      res.status(404).json({ error: 'Établissement introuvable dans votre organisation' });
      return;
    }

    await db.establishments.updateOne(
      { id: req.params.id, organization_id: orgId },
      {
        $set: {
          name: parsed.data.name ?? existing.name,
          tagline: parsed.data.tagline ?? existing.tagline,
          description: parsed.data.description ?? existing.description,
          category: parsed.data.category ?? existing.category,
          location_city: parsed.data.locationCity ?? existing.location_city,
          location_region: parsed.data.locationRegion ?? existing.location_region,
          address: parsed.data.address ?? existing.address,
          opening_hours: parsed.data.openingHours ?? existing.opening_hours,
          contact_email: parsed.data.contactEmail ?? existing.contact_email,
          contact_phone: parsed.data.contactPhone ?? existing.contact_phone,
          welfare_charter: parsed.data.welfareCharter ?? existing.welfare_charter,
          cover_url:
            parsed.data.coverUrl && parsed.data.coverUrl.startsWith('/') ? parsed.data.coverUrl : existing.cover_url,
        },
      }
    );

    await writeAuditLog({
      actorId: req.user!.id,
      actorRole: 'LOCATEUR',
      organizationId: orgId,
      action: 'ESTABLISHMENT_UPDATED',
      targetType: 'ESTABLISHMENT',
      targetId: req.params.id,
    });

    res.json({ ok: true });
  })
);

// 3. Animals CRUD + Welfare Status + Archive
router.get(
  '/animals',
  wrap(async (req, res) => {
    const db = getDb();
    const orgId = getScopedOrgId(req);
    const includeArchived = req.query.archived === 'true';

    const filter: Record<string, unknown> = { organization_id: orgId };
    if (!includeArchived) filter.archived = 0;

    const [rows, establishments] = await Promise.all([
      db.animals.find(filter, { sort: { archived: 1, created_at: -1 } }),
      db.establishments.find({ organization_id: orgId }),
    ]);

    const estMap = new Map(establishments.map((e) => [e.id, e]));
    const animals = rows.map((a) => ({
      ...a,
      establishment_name: estMap.get(a.establishment_id)?.name || '',
    }));

    res.json({ animals });
  })
);

const animalSchema = z.object({
  establishmentId: z.string().min(1),
  name: z.string().trim().min(2).max(80),
  species: z.string().trim().min(2).max(60),
  breed: z.string().trim().min(2).max(80),
  ageYears: z.number().int().min(0).max(50),
  gender: z.string().trim().min(1).max(30),
  bio: z.string().trim().min(5).max(800),
  temperament: z.string().trim().min(3).max(200),
  welfareStatus: z.enum(['AVAILABLE', 'RESTING', 'MEDICAL_HOLD', 'RESTRICTED', 'RETIRED']).optional().default('AVAILABLE'),
  maxDailySessions: z.number().int().min(1).max(6).default(2),
  maxRiderWeightKg: z.number().int().min(15).max(130).nullable().optional(),
  restrictions: z.array(z.string()).optional().default([]),
  photoUrl: z.string().optional(),
});

router.post(
  '/animals',
  wrap(async (req, res) => {
    const parsed = animalSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Profil animal invalide', details: parsed.error.flatten() });
      return;
    }

    const db = getDb();
    const orgId = getScopedOrgId(req);
    const est = await db.establishments.findOne({ id: parsed.data.establishmentId, organization_id: orgId });
    if (!est) {
      res.status(403).json({ error: 'Établissement hors de votre organisation' });
      return;
    }

    const id = crypto.randomUUID();
    const photo =
      parsed.data.photoUrl && parsed.data.photoUrl.startsWith('/')
        ? parsed.data.photoUrl
        : '/src/assets/images/animal_lusitano_portrait_light_1795177016021.jpg';

    await db.animals.insertOne({
      id,
      organization_id: orgId,
      establishment_id: parsed.data.establishmentId,
      name: parsed.data.name,
      species: parsed.data.species,
      breed: parsed.data.breed,
      age_years: parsed.data.ageYears,
      gender: parsed.data.gender,
      bio: parsed.data.bio,
      temperament: parsed.data.temperament,
      photo_url: photo,
      gallery_json: '[]',
      welfare_status: parsed.data.welfareStatus,
      rest_until: null,
      max_daily_sessions: parsed.data.maxDailySessions,
      max_rider_weight_kg: parsed.data.maxRiderWeightKg ?? null,
      restrictions_json: JSON.stringify(parsed.data.restrictions),
      allowed_activities_json: '[]',
      documents_json: '[]',
      archived: 0,
      is_demo: 0,
      created_at: new Date().toISOString(),
    });

    await writeAuditLog({
      actorId: req.user!.id,
      actorRole: 'LOCATEUR',
      organizationId: orgId,
      action: 'ANIMAL_CREATED',
      targetType: 'ANIMAL',
      targetId: id,
    });

    res.status(201).json({ ok: true, id });
  })
);

router.patch(
  '/animals/:id',
  wrap(async (req, res) => {
    const parsed = animalSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Données animal invalides' });
      return;
    }

    const db = getDb();
    const orgId = getScopedOrgId(req);
    const existing = await db.animals.findOne({ id: req.params.id, organization_id: orgId });
    if (!existing) {
      res.status(404).json({ error: 'Animal introuvable dans votre organisation' });
      return;
    }

    await db.animals.updateOne(
      { id: req.params.id, organization_id: orgId },
      {
        $set: {
          name: parsed.data.name ?? existing.name,
          species: parsed.data.species ?? existing.species,
          breed: parsed.data.breed ?? existing.breed,
          age_years: parsed.data.ageYears ?? existing.age_years,
          gender: parsed.data.gender ?? existing.gender,
          bio: parsed.data.bio ?? existing.bio,
          temperament: parsed.data.temperament ?? existing.temperament,
          welfare_status: parsed.data.welfareStatus ?? existing.welfare_status,
          max_daily_sessions: parsed.data.maxDailySessions ?? existing.max_daily_sessions,
          max_rider_weight_kg:
            parsed.data.maxRiderWeightKg !== undefined ? parsed.data.maxRiderWeightKg : existing.max_rider_weight_kg,
          photo_url:
            parsed.data.photoUrl && parsed.data.photoUrl.startsWith('/') ? parsed.data.photoUrl : existing.photo_url,
        },
      }
    );

    res.json({ ok: true });
  })
);

router.patch(
  '/animals/:id/archive',
  wrap(async (req, res) => {
    const db = getDb();
    const orgId = getScopedOrgId(req);
    const existing = await db.animals.findOne({ id: req.params.id, organization_id: orgId });
    if (!existing) {
      res.status(404).json({ error: 'Animal introuvable dans votre organisation' });
      return;
    }
    const nextArchived = existing.archived ? 0 : 1;
    await db.animals.updateOne({ id: existing.id, organization_id: orgId }, { $set: { archived: nextArchived } });
    res.json({ ok: true, archived: Boolean(nextArchived) });
  })
);

// 4. Experiences CRUD + Edit + Publish/Unpublish
router.get(
  '/experiences',
  wrap(async (req, res) => {
    const db = getDb();
    const orgId = getScopedOrgId(req);
    const [rows, establishments] = await Promise.all([
      db.experiences.find({ organization_id: orgId }, { sort: { created_at: -1 } }),
      db.establishments.find({ organization_id: orgId }),
    ]);
    const estMap = new Map(establishments.map((e) => [e.id, e]));
    const experiences = rows.map((e) => ({
      ...e,
      establishment_name: estMap.get(e.establishment_id)?.name || '',
    }));
    res.json({ experiences });
  })
);

const experienceSchema = z.object({
  establishmentId: z.string().min(1),
  title: z.string().trim().min(4).max(120),
  category: z.string().trim().min(2).max(80),
  species: z.string().trim().min(2).max(60),
  shortSummary: z.string().trim().min(10).max(240),
  description: z.string().trim().min(20).max(3000),
  durationMinutes: z.number().int().min(15).max(480),
  priceCents: z.number().int().min(500).max(500000),
  maxParticipants: z.number().int().min(1).max(30),
  minAge: z.number().int().min(1).max(99),
  supervisionLevel: z.string().trim().min(3).max(150),
  safetyRequirements: z.string().trim().min(5).max(500),
  participationConditions: z.string().trim().min(5).max(500),
  welfareNotes: z.string().trim().min(5).max(500),
  animalIds: z.array(z.string()).default([]),
  coverUrl: z.string().optional(),
  status: z.enum(['PUBLISHED', 'PAUSED']).optional().default('PUBLISHED'),
});

router.post(
  '/experiences',
  wrap(async (req, res) => {
    const parsed = experienceSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Champs expérience invalides', details: parsed.error.flatten() });
      return;
    }

    const db = getDb();
    const orgId = getScopedOrgId(req);
    const est = await db.establishments.findOne({ id: parsed.data.establishmentId, organization_id: orgId });
    if (!est) {
      res.status(403).json({ error: 'Établissement hors de votre organisation' });
      return;
    }

    const id = crypto.randomUUID();
    const slug = `${parsed.data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${id.slice(0, 6)}`;
    const coverUrl =
      parsed.data.coverUrl && parsed.data.coverUrl.startsWith('/')
        ? parsed.data.coverUrl
        : '/src/assets/images/hero_equestrian_valley_1795174329340.jpg';
    const nowIso = new Date().toISOString();

    await db.experiences.insertOne({
      id,
      organization_id: orgId,
      establishment_id: parsed.data.establishmentId,
      title: parsed.data.title,
      slug,
      category: parsed.data.category,
      species: parsed.data.species,
      short_summary: parsed.data.shortSummary,
      description: parsed.data.description,
      duration_minutes: parsed.data.durationMinutes,
      price_cents: parsed.data.priceCents,
      currency: 'EUR',
      max_participants: parsed.data.maxParticipants,
      min_age: parsed.data.minAge,
      supervision_level: parsed.data.supervisionLevel,
      safety_requirements: parsed.data.safetyRequirements,
      participation_conditions: parsed.data.participationConditions,
      welfare_notes: parsed.data.welfareNotes,
      cover_url: coverUrl,
      gallery_json: JSON.stringify([coverUrl]),
      animal_ids_json: JSON.stringify(parsed.data.animalIds),
      faq_json: '[]',
      status: parsed.data.status,
      featured: 0,
      rating_avg: 0,
      review_count: 0,
      is_demo: 0,
      created_at: nowIso,
    });

    const avDocs: AvailabilityDoc[] = [];
    for (let d = 0; d < 14; d++) {
      const dt = new Date();
      dt.setDate(dt.getDate() + d);
      const dateIso = dt.toISOString().slice(0, 10);
      avDocs.push({
        id: crypto.randomUUID(),
        experience_id: id,
        organization_id: orgId,
        date_iso: dateIso,
        slot_time: '09:30',
        capacity: parsed.data.maxParticipants,
        booked_count: 0,
        blocked_reason: null,
      });
      avDocs.push({
        id: crypto.randomUUID(),
        experience_id: id,
        organization_id: orgId,
        date_iso: dateIso,
        slot_time: '14:30',
        capacity: parsed.data.maxParticipants,
        booked_count: 0,
        blocked_reason: null,
      });
    }
    await db.availabilities.insertMany(avDocs);

    res.status(201).json({ ok: true, id, slug });
  })
);

router.patch(
  '/experiences/:id',
  wrap(async (req, res) => {
    const parsed = experienceSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Données expérience invalides' });
      return;
    }

    const db = getDb();
    const orgId = getScopedOrgId(req);
    const existing = await db.experiences.findOne({ id: req.params.id, organization_id: orgId });
    if (!existing) {
      res.status(404).json({ error: 'Expérience introuvable dans votre organisation' });
      return;
    }

    const nextCover =
      parsed.data.coverUrl && parsed.data.coverUrl.startsWith('/') ? parsed.data.coverUrl : existing.cover_url;

    await db.experiences.updateOne(
      { id: req.params.id, organization_id: orgId },
      {
        $set: {
          title: parsed.data.title ?? existing.title,
          category: parsed.data.category ?? existing.category,
          species: parsed.data.species ?? existing.species,
          short_summary: parsed.data.shortSummary ?? existing.short_summary,
          description: parsed.data.description ?? existing.description,
          duration_minutes: parsed.data.durationMinutes ?? existing.duration_minutes,
          price_cents: parsed.data.priceCents ?? existing.price_cents,
          max_participants: parsed.data.maxParticipants ?? existing.max_participants,
          min_age: parsed.data.minAge ?? existing.min_age,
          supervision_level: parsed.data.supervisionLevel ?? existing.supervision_level,
          safety_requirements: parsed.data.safetyRequirements ?? existing.safety_requirements,
          participation_conditions: parsed.data.participationConditions ?? existing.participation_conditions,
          welfare_notes: parsed.data.welfareNotes ?? existing.welfare_notes,
          cover_url: nextCover,
          animal_ids_json: parsed.data.animalIds ? JSON.stringify(parsed.data.animalIds) : existing.animal_ids_json,
        },
      }
    );

    res.json({ ok: true });
  })
);

router.patch(
  '/experiences/:id/toggle',
  wrap(async (req, res) => {
    const db = getDb();
    const orgId = getScopedOrgId(req);
    const exp = await db.experiences.findOne({ id: req.params.id, organization_id: orgId });
    if (!exp) {
      res.status(404).json({ error: 'Expérience introuvable dans votre organisation' });
      return;
    }
    const nextStatus = exp.status === 'PUBLISHED' ? 'PAUSED' : 'PUBLISHED';
    await db.experiences.updateOne({ id: exp.id, organization_id: orgId }, { $set: { status: nextStatus } });
    res.json({ ok: true, status: nextStatus });
  })
);

// 5. Calendar & Availabilities Management
router.get(
  '/calendar',
  wrap(async (req, res) => {
    const db = getDb();
    const orgId = getScopedOrgId(req);
    const experienceId = typeof req.query.experienceId === 'string' ? req.query.experienceId : '';

    const since = new Date();
    since.setDate(since.getDate() - 2);
    const sinceIso = since.toISOString().slice(0, 10);

    const filter: Record<string, unknown> = { organization_id: orgId, date_iso: { $gte: sinceIso } };
    if (experienceId) filter.experience_id = experienceId;

    const [rawSlots, experiences] = await Promise.all([
      db.availabilities.find(filter, { sort: { date_iso: 1, slot_time: 1 }, limit: experienceId ? 60 : 80 }),
      db.experiences.find({ organization_id: orgId }),
    ]);

    const expMap = new Map(experiences.map((e) => [e.id, e]));
    const slots = rawSlots.map((av) => ({
      ...av,
      experience_title: expMap.get(av.experience_id)?.title || '',
    }));

    res.json({ slots });
  })
);

router.post(
  '/calendar/slots',
  wrap(async (req, res) => {
    const schema = z.object({
      experienceId: z.string().min(1),
      dateIso: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      slotTime: z.string().regex(/^\d{2}:\d{2}$/),
      capacity: z.number().int().min(1).max(30),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Créneau invalide' });
      return;
    }

    const db = getDb();
    const orgId = getScopedOrgId(req);
    const exp = await db.experiences.findOne({ id: parsed.data.experienceId, organization_id: orgId });
    if (!exp) {
      res.status(403).json({ error: 'Expérience hors de votre organisation' });
      return;
    }

    const existing = await db.availabilities.findOne({
      experience_id: parsed.data.experienceId,
      date_iso: parsed.data.dateIso,
      slot_time: parsed.data.slotTime,
    });

    if (existing) {
      await db.availabilities.updateOne(
        { id: existing.id },
        { $set: { capacity: Math.max(existing.booked_count, parsed.data.capacity), blocked_reason: null } }
      );
    } else {
      await db.availabilities.insertOne({
        id: crypto.randomUUID(),
        experience_id: parsed.data.experienceId,
        organization_id: orgId,
        date_iso: parsed.data.dateIso,
        slot_time: parsed.data.slotTime,
        capacity: parsed.data.capacity,
        booked_count: 0,
        blocked_reason: null,
      });
    }

    res.status(201).json({ ok: true });
  })
);

router.patch(
  '/calendar/slots/:id',
  wrap(async (req, res) => {
    const schema = z.object({
      capacity: z.number().int().min(1).max(30).optional(),
      blockedReason: z.string().max(180).nullable().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Mise à jour du créneau invalide' });
      return;
    }

    const db = getDb();
    const orgId = getScopedOrgId(req);
    const slot = await db.availabilities.findOne({ id: req.params.id, organization_id: orgId });
    if (!slot) {
      res.status(404).json({ error: 'Créneau introuvable' });
      return;
    }

    const nextCap = parsed.data.capacity !== undefined ? Math.max(slot.booked_count, parsed.data.capacity) : slot.capacity;
    const nextBlocked = parsed.data.blockedReason !== undefined ? parsed.data.blockedReason : slot.blocked_reason;

    await db.availabilities.updateOne(
      { id: slot.id, organization_id: orgId },
      { $set: { capacity: nextCap, blocked_reason: nextBlocked } }
    );

    res.json({ ok: true });
  })
);

// 6. Bookings List & Detail
router.get(
  '/bookings',
  wrap(async (req, res) => {
    const db = getDb();
    const orgId = getScopedOrgId(req);
    const [rawBookings, experiences, establishments, users] = await Promise.all([
      db.bookings.find({ organization_id: orgId }, { sort: { date_iso: -1, slot_time: 1 } }),
      db.experiences.find({ organization_id: orgId }),
      db.establishments.find({ organization_id: orgId }),
      db.users.find({}),
    ]);

    const expMap = new Map(experiences.map((e) => [e.id, e]));
    const estMap = new Map(establishments.map((e) => [e.id, e]));
    const userMap = new Map(users.map((u) => [u.id, u]));

    const bookings = rawBookings.map((b) => {
      const exp = expMap.get(b.experience_id);
      const est = estMap.get(b.establishment_id);
      const u = userMap.get(b.customer_id);
      return {
        ...b,
        experience_title: exp?.title || '',
        experience_slug: exp?.slug || '',
        establishment_name: est?.name || '',
        customer_name: u?.name || 'Client',
        customer_email: u?.email || '',
        customer_phone: u?.phone || '',
      };
    });

    res.json({ bookings });
  })
);

router.get(
  '/bookings/:id',
  wrap(async (req, res) => {
    const db = getDb();
    const orgId = getScopedOrgId(req);
    const b = await db.bookings.findOne({ id: req.params.id, organization_id: orgId });
    if (!b) {
      res.status(404).json({ error: 'Réservation introuvable dans votre organisation' });
      return;
    }

    const [exp, est, u] = await Promise.all([
      db.experiences.findOne({ id: b.experience_id }),
      db.establishments.findOne({ id: b.establishment_id }),
      db.users.findOne({ id: b.customer_id }),
    ]);

    res.json({
      booking: {
        ...b,
        experience_title: exp?.title || '',
        experience_slug: exp?.slug || '',
        duration_minutes: exp?.duration_minutes || 90,
        cover_url: exp?.cover_url || '',
        establishment_name: est?.name || '',
        location_city: est?.location_city || '',
        customer_name: u?.name || 'Client',
        customer_email: u?.email || '',
        customer_phone: u?.phone || '',
      },
    });
  })
);

// 7. Reviews List
router.get(
  '/reviews',
  wrap(async (req, res) => {
    const db = getDb();
    const orgId = getScopedOrgId(req);
    const [establishments, experiences, users] = await Promise.all([
      db.establishments.find({ organization_id: orgId }),
      db.experiences.find({ organization_id: orgId }),
      db.users.find({}),
    ]);

    const estIds = establishments.map((e) => e.id);
    const rawReviews =
      estIds.length > 0
        ? await db.reviews.find({ establishment_id: { $in: estIds } }, { sort: { created_at: -1 } })
        : [];

    const estMap = new Map(establishments.map((e) => [e.id, e]));
    const expMap = new Map(experiences.map((e) => [e.id, e]));
    const userMap = new Map(users.map((u) => [u.id, u]));

    const reviews = rawReviews.map((r) => ({
      ...r,
      experience_title: expMap.get(r.experience_id)?.title || '',
      establishment_name: estMap.get(r.establishment_id)?.name || '',
      customer_name: userMap.get(r.customer_id)?.name || 'Visiteur ANIMORA',
    }));
    res.json({ reviews });
  })
);

// 8. Finance CSV Export
router.get(
  '/finance/export.csv',
  wrap(async (req, res) => {
    const db = getDb();
    const orgId = getScopedOrgId(req);
    const [payments, bookings, experiences] = await Promise.all([
      db.payments.find({ organization_id: orgId }, { sort: { created_at: -1 } }),
      db.bookings.find({ organization_id: orgId }),
      db.experiences.find({ organization_id: orgId }),
    ]);

    const bookingMap = new Map(bookings.map((b) => [b.id, b]));
    const expMap = new Map(experiences.map((e) => [e.id, e]));

    const header = 'Reference,SessionDate,Experience,GrossEUR,CommissionEUR,NetEUR,Status,CreatedAt\n';
    const lines = payments
      .map((p) => {
        const b = bookingMap.get(p.booking_id);
        const expTitle = b ? expMap.get(b.experience_id)?.title || '' : '';
        return [
          b?.reference_code || '',
          b?.date_iso || '',
          `"${String(expTitle).replace(/"/g, '""')}"`,
          (p.amount_cents / 100).toFixed(2),
          (p.commission_cents / 100).toFixed(2),
          (p.net_cents / 100).toFixed(2),
          p.status,
          p.created_at,
        ].join(',');
      })
      .join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="animora-locateur-export.csv"');
    res.send(header + lines);
  })
);

export default router;
