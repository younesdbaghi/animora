import { Router, type NextFunction, type Request, type Response } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { getDb } from '../db/database.ts';
import { AuthedRequest } from '../middleware/auth.ts';

const router = Router();

const wrap =
  (fn: (req: AuthedRequest, res: Response, next: NextFunction) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) => {
    fn(req as AuthedRequest, res, next).catch(next);
  };

function safeJsonParse<T>(str: string | null | undefined, fallback: T): T {
  if (!str) return fallback;
  try {
    return JSON.parse(str) as T;
  } catch {
    return fallback;
  }
}

router.get(
  '/stats',
  wrap(async (_req, res) => {
    const db = getDb();
    const [establishments, experiences, animals, reviews] = await Promise.all([
      db.establishments.countDocuments({ status: 'ACTIVE' }),
      db.experiences.countDocuments({ status: 'PUBLISHED' }),
      db.animals.countDocuments({ archived: 0 }),
      db.reviews.find({}),
    ]);

    const reviewsCount = reviews.length;
    const avg = reviewsCount > 0 ? reviews.reduce((s, r) => s + r.rating, 0) / reviewsCount : 4.9;

    res.json({
      establishments,
      experiences,
      animals,
      reviewsCount,
      averageRating: Number(avg.toFixed(2)),
    });
  })
);

router.get(
  '/animals',
  wrap(async (_req, res) => {
    const db = getDb();
    const [animalsList, establishments] = await Promise.all([
      db.animals.find({ archived: 0 }, { sort: { welfare_status: 1, created_at: 1 } }),
      db.establishments.find({ status: 'ACTIVE' }),
    ]);

    const estMap = new Map(establishments.map((e) => [e.id, e]));
    const animals = animalsList
      .filter((a) => estMap.has(a.establishment_id))
      .slice(0, 8)
      .map((a) => {
        const est = estMap.get(a.establishment_id)!;
        return {
          id: a.id,
          name: a.name,
          species: a.species,
          breed: a.breed,
          age_years: a.age_years,
          gender: a.gender,
          bio: a.bio,
          temperament: a.temperament,
          photo_url: a.photo_url,
          welfare_status: a.welfare_status,
          establishment_name: est.name,
          establishment_slug: est.slug,
          city: est.location_city,
        };
      });

    res.json({ animals });
  })
);

router.get(
  '/destinations',
  wrap(async (_req, res) => {
    const db = getDb();
    const [establishments, experiences] = await Promise.all([
      db.establishments.find({ status: 'ACTIVE' }),
      db.experiences.find({ status: 'PUBLISHED' }),
    ]);

    const countByEst = new Map<string, number>();
    for (const exp of experiences) {
      countByEst.set(exp.establishment_id, (countByEst.get(exp.establishment_id) || 0) + 1);
    }

    const destinations = establishments
      .map((est) => ({
        region: est.location_region,
        city: est.location_city,
        country: est.location_country,
        coverUrl: est.cover_url,
        tagline: est.tagline,
        experienceCount: countByEst.get(est.id) || 0,
      }))
      .sort((a, b) => b.experienceCount - a.experienceCount);

    res.json({ destinations });
  })
);

router.get(
  '/experiences',
  wrap(async (req, res) => {
    const db = getDb();
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const species = typeof req.query.species === 'string' ? req.query.species.trim() : '';
    const location = typeof req.query.location === 'string' ? req.query.location.trim().toLowerCase() : '';
    const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : null;
    const maxDuration = req.query.maxDuration ? Number(req.query.maxDuration) : null;
    const date = typeof req.query.date === 'string' ? req.query.date.trim() : '';
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'popular';
    const featured = req.query.featured === 'true';
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));

    const todayIso = new Date().toISOString().slice(0, 10);

    const [allExps, establishments, availabilities, userFavs] = await Promise.all([
      db.experiences.find({ status: 'PUBLISHED' }),
      db.establishments.find({ status: 'ACTIVE' }),
      db.availabilities.find({ date_iso: { $gte: todayIso }, blocked_reason: null }),
      req.user ? db.favorites.find({ user_id: req.user.id }) : Promise.resolve([]),
    ]);

    const estMap = new Map(establishments.map((e) => [e.id, e]));
    const favoriteSet = new Set(userFavs.map((f) => f.experience_id));

    const spotsByExp = new Map<string, number>();
    const availableExpOnDate = new Set<string>();
    for (const av of availabilities) {
      const rem = Math.max(0, av.capacity - av.booked_count);
      spotsByExp.set(av.experience_id, (spotsByExp.get(av.experience_id) || 0) + rem);
      if (date && av.date_iso === date && rem > 0) {
        availableExpOnDate.add(av.experience_id);
      }
    }

    const filtered = allExps.filter((e) => {
      const est = estMap.get(e.establishment_id);
      if (!est) return false;
      if (q) {
        const hay = `${e.title} ${e.short_summary} ${est.name} ${est.location_city}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (category && category !== 'ALL' && e.category !== category) return false;
      if (species && species !== 'ALL' && e.species !== species) return false;
      if (location && location !== 'ALL') {
        const locHay = `${est.location_city} ${est.location_region}`.toLowerCase();
        if (!locHay.includes(location)) return false;
      }
      if (maxPrice && !Number.isNaN(maxPrice) && e.price_cents > Math.round(maxPrice * 100)) return false;
      if (maxDuration && !Number.isNaN(maxDuration) && e.duration_minutes > maxDuration) return false;
      if (featured && !e.featured) return false;
      if (date && !availableExpOnDate.has(e.id)) return false;
      return true;
    });

    filtered.sort((a, b) => {
      if (sort === 'rating') {
        return b.rating_avg - a.rating_avg || b.review_count - a.review_count;
      }
      if (sort === 'price_asc') return a.price_cents - b.price_cents;
      if (sort === 'price_desc') return b.price_cents - a.price_cents;
      return b.featured - a.featured || b.review_count - a.review_count || b.rating_avg - a.rating_avg;
    });

    const total = filtered.length;
    const offset = (page - 1) * limit;
    const sliced = filtered.slice(offset, offset + limit);

    const items = sliced.map((r) => {
      const est = estMap.get(r.establishment_id)!;
      return {
        id: r.id,
        slug: r.slug,
        title: r.title,
        category: r.category,
        species: r.species,
        shortSummary: r.short_summary,
        durationMinutes: r.duration_minutes,
        priceCents: r.price_cents,
        currency: r.currency,
        maxParticipants: r.max_participants,
        minAge: r.min_age,
        supervisionLevel: r.supervision_level,
        coverUrl: r.cover_url,
        featured: Boolean(r.featured),
        ratingAvg: r.rating_avg,
        reviewCount: r.review_count,
        remainingSpots: spotsByExp.get(r.id) || 0,
        isFavorite: favoriteSet.has(r.id),
        establishment: {
          id: est.id,
          name: est.name,
          slug: est.slug,
          city: est.location_city,
          region: est.location_region,
          verified: Boolean(est.verified_badge),
        },
      };
    });

    res.json({
      experiences: items,
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  })
);

router.get(
  '/experiences/:slugOrId',
  wrap(async (req, res) => {
    const db = getDb();
    const key = req.params.slugOrId;
    const row = await db.experiences.findOne({
      status: 'PUBLISHED',
      $or: [{ slug: key }, { id: key }],
    });

    if (!row) {
      res.status(404).json({ error: 'Expérience introuvable' });
      return;
    }

    const est = await db.establishments.findOne({ id: row.establishment_id });
    if (!est) {
      res.status(404).json({ error: 'Établissement associé introuvable' });
      return;
    }

    const animalIds = safeJsonParse<string[]>(row.animal_ids_json, []);
    const animals =
      animalIds.length > 0
        ? await db.animals.find({ id: { $in: animalIds }, archived: 0 })
        : [];

    const blockingAnimals = animals.filter(
      (a) => a.welfare_status === 'RESTING' || a.welfare_status === 'MEDICAL_HOLD' || a.welfare_status === 'RETIRED'
    );
    const allAnimalsBlocked = animals.length > 0 && blockingAnimals.length === animals.length;

    const todayIso = new Date().toISOString().slice(0, 10);
    const [availabilities, rawReviews, users, favDoc] = await Promise.all([
      db.availabilities.find(
        { experience_id: row.id, date_iso: { $gte: todayIso } },
        { sort: { date_iso: 1, slot_time: 1 }, limit: 42 }
      ),
      db.reviews.find({ experience_id: row.id }, { sort: { created_at: -1 } }),
      db.users.find({}),
      req.user ? db.favorites.findOne({ user_id: req.user.id, experience_id: row.id }) : Promise.resolve(null),
    ]);

    const userMap = new Map(users.map((u) => [u.id, u]));
    const reviews = rawReviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      title: r.title,
      comment: r.comment,
      verified: r.verified,
      created_at: r.created_at,
      customer_name: userMap.get(r.customer_id)?.name || 'Visiteur ANIMORA',
    }));

    res.json({
      experience: {
        id: row.id,
        slug: row.slug,
        organizationId: row.organization_id,
        establishmentId: row.establishment_id,
        title: row.title,
        category: row.category,
        species: row.species,
        shortSummary: row.short_summary,
        description: row.description,
        durationMinutes: row.duration_minutes,
        priceCents: row.price_cents,
        currency: row.currency,
        maxParticipants: row.max_participants,
        minAge: row.min_age,
        supervisionLevel: row.supervision_level,
        safetyRequirements: row.safety_requirements,
        participationConditions: row.participation_conditions,
        welfareNotes: row.welfare_notes,
        coverUrl: row.cover_url,
        gallery: safeJsonParse<string[]>(row.gallery_json, []),
        faq: safeJsonParse<{ q: string; a: string }[]>(row.faq_json, []),
        ratingAvg: row.rating_avg,
        reviewCount: row.review_count,
        isFavorite: Boolean(favDoc),
        allAnimalsBlocked,
        establishment: {
          id: est.id,
          name: est.name,
          slug: est.slug,
          tagline: est.tagline,
          city: est.location_city,
          region: est.location_region,
          country: est.location_country,
          verified: Boolean(est.verified_badge),
          welfareCharter: est.welfare_charter,
          logoUrl: est.logo_url,
        },
        animals: animals.map((a) => ({
          id: a.id,
          name: a.name,
          species: a.species,
          breed: a.breed,
          ageYears: a.age_years,
          gender: a.gender,
          bio: a.bio,
          temperament: a.temperament,
          photoUrl: a.photo_url,
          welfareStatus: a.welfare_status,
          restUntil: a.rest_until,
          maxRiderWeightKg: a.max_rider_weight_kg,
          restrictions: safeJsonParse<string[]>(a.restrictions_json, []),
        })),
        availabilities: availabilities.map((av) => ({
          id: av.id,
          dateIso: av.date_iso,
          slotTime: av.slot_time,
          capacity: av.capacity,
          bookedCount: av.booked_count,
          remaining: Math.max(0, av.capacity - av.booked_count),
          blockedReason:
            av.blocked_reason || (allAnimalsBlocked ? 'Animal associé actuellement au repos bien-être' : null),
        })),
        reviews,
      },
    });
  })
);

router.get(
  '/providers',
  wrap(async (_req, res) => {
    const db = getDb();
    const [rows, experiences, animals] = await Promise.all([
      db.establishments.find({ status: 'ACTIVE' }, { sort: { verified_badge: -1, rating_avg: -1 } }),
      db.experiences.find({ status: 'PUBLISHED' }),
      db.animals.find({ archived: 0 }),
    ]);

    const expCount = new Map<string, number>();
    for (const e of experiences) expCount.set(e.establishment_id, (expCount.get(e.establishment_id) || 0) + 1);
    const aniCount = new Map<string, number>();
    for (const a of animals) aniCount.set(a.establishment_id, (aniCount.get(a.establishment_id) || 0) + 1);

    res.json({
      providers: rows.map((r) => ({
        id: r.id,
        slug: r.slug,
        name: r.name,
        tagline: r.tagline,
        category: r.category,
        city: r.location_city,
        region: r.location_region,
        country: r.location_country,
        coverUrl: r.cover_url,
        logoUrl: r.logo_url,
        verified: Boolean(r.verified_badge),
        ratingAvg: r.rating_avg,
        reviewCount: r.review_count,
        experiencesCount: expCount.get(r.id) || 0,
        animalsCount: aniCount.get(r.id) || 0,
      })),
    });
  })
);

router.get(
  '/providers/:slugOrId',
  wrap(async (req, res) => {
    const db = getDb();
    const key = req.params.slugOrId;
    const est = await db.establishments.findOne({
      status: 'ACTIVE',
      $or: [{ slug: key }, { id: key }],
    });

    if (!est) {
      res.status(404).json({ error: 'Établissement partenaire introuvable' });
      return;
    }

    const [experiences, animals, rawReviews, users] = await Promise.all([
      db.experiences.find({ establishment_id: est.id, status: 'PUBLISHED' }),
      db.animals.find({ establishment_id: est.id, archived: 0 }),
      db.reviews.find({ establishment_id: est.id }, { sort: { created_at: -1 } }),
      db.users.find({}),
    ]);

    const userMap = new Map(users.map((u) => [u.id, u]));
    const expMap = new Map(experiences.map((e) => [e.id, e]));

    const reviews = rawReviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      title: r.title,
      comment: r.comment,
      created_at: r.created_at,
      customer_name: userMap.get(r.customer_id)?.name || 'Visiteur ANIMORA',
      experience_title: expMap.get(r.experience_id)?.title || '',
    }));

    res.json({
      provider: {
        id: est.id,
        slug: est.slug,
        name: est.name,
        tagline: est.tagline,
        description: est.description,
        category: est.category,
        city: est.location_city,
        region: est.location_region,
        country: est.location_country,
        address: est.address,
        logoUrl: est.logo_url,
        coverUrl: est.cover_url,
        gallery: safeJsonParse<string[]>(est.gallery_json, []),
        openingHours: est.opening_hours,
        contactEmail: est.contact_email,
        contactPhone: est.contact_phone,
        welfareCharter: est.welfare_charter,
        verified: Boolean(est.verified_badge),
        verificationStatus: est.verification_status,
        ratingAvg: est.rating_avg,
        reviewCount: est.review_count,
        experiences,
        animals,
        reviews,
      },
    });
  })
);

router.get(
  '/reviews',
  wrap(async (_req, res) => {
    const db = getDb();
    const [rawReviews, users, experiences, establishments] = await Promise.all([
      db.reviews.find({}, { sort: { created_at: -1 }, limit: 6 }),
      db.users.find({}),
      db.experiences.find({}),
      db.establishments.find({}),
    ]);

    const userMap = new Map(users.map((u) => [u.id, u]));
    const expMap = new Map(experiences.map((e) => [e.id, e]));
    const estMap = new Map(establishments.map((e) => [e.id, e]));

    const reviews = rawReviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      title: r.title,
      comment: r.comment,
      created_at: r.created_at,
      customer_name: userMap.get(r.customer_id)?.name || 'Visiteur ANIMORA',
      experience_title: expMap.get(r.experience_id)?.title || '',
      experience_slug: expMap.get(r.experience_id)?.slug || '',
      establishment_name: estMap.get(r.establishment_id)?.name || '',
    }));
    res.json({ reviews });
  })
);

router.post(
  '/contact',
  wrap(async (req, res) => {
    const schema = z.object({
      name: z.string().trim().min(2).max(100),
      email: z.string().trim().email(),
      subject: z.string().trim().min(3).max(150),
      message: z.string().trim().min(10).max(2000),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Veuillez renseigner tous les champs requis', details: parsed.error.flatten() });
      return;
    }

    const db = getDb();
    const id = crypto.randomUUID();
    await db.contact_inquiries.insertOne({
      id,
      name: parsed.data.name,
      email: parsed.data.email,
      subject: parsed.data.subject,
      message: parsed.data.message,
      created_at: new Date().toISOString(),
    });

    res.status(201).json({ ok: true, id, message: 'Votre demande a bien été transmise à l’équipe ANIMORA.' });
  })
);

router.post(
  '/newsletter',
  wrap(async (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!z.string().email().safeParse(email).success) {
      res.status(400).json({ error: 'Adresse e-mail valide requise' });
      return;
    }
    const db = getDb();
    const existing = await db.newsletter_subscribers.findOne({ email });
    if (!existing) {
      await db.newsletter_subscribers.insertOne({
        id: crypto.randomUUID(),
        email,
        created_at: new Date().toISOString(),
      });
    }
    res.json({ ok: true, message: 'Inscription à la lettre ANIMORA confirmée.' });
  })
);

export default router;
