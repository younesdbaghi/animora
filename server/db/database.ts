import { MongoClient, type Collection, type Db, type Document, type Filter, type Sort } from 'mongodb';
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

export interface PlanDoc {
  id: string;
  name: string;
  slug: string;
  monthly_price_cents: number;
  commission_bps: number;
  max_establishments: number;
  max_animals: number;
  features_json: string;
}

export interface OrganizationDoc {
  id: string;
  name: string;
  slug: string;
  plan_id: string | null;
  subscription_status: string;
  commission_bps: number;
  legal_name: string;
  registration_number: string;
  country: string;
  status: string;
  is_demo: number;
  created_at: string;
}

export interface EstablishmentDoc {
  id: string;
  organization_id: string;
  name: string;
  slug: string;
  tagline: string;
  description: string;
  category: string;
  location_city: string;
  location_region: string;
  location_country: string;
  address: string;
  latitude: number;
  longitude: number;
  logo_url: string;
  cover_url: string;
  gallery_json: string;
  opening_hours: string;
  contact_email: string;
  contact_phone: string;
  welfare_charter: string;
  verification_status: string;
  verified_badge: number;
  documents_json: string;
  rating_avg: number;
  review_count: number;
  status: string;
  is_demo: number;
  created_at: string;
}

export interface UserDoc {
  id: string;
  name: string;
  email: string;
  phone: string;
  password_hash: string;
  role: 'LOCATEUR' | 'CLIENT';
  organization_id: string | null;
  establishment_id: string | null;
  status: string;
  email_verified: number;
  verification_token: string | null;
  reset_token: string | null;
  reset_expires_at: string | null;
  permissions_json: string;
  avatar_url: string;
  language_pref: 'fr' | 'en';
  guide_progress_json: string;
  last_login_at: string | null;
  is_demo: number;
  created_at: string;
}

export interface SessionDoc {
  id: string;
  user_id: string;
  refresh_token_hash: string;
  user_agent: string;
  revoked: number;
  expires_at: string;
  created_at: string;
}

export interface AnimalDoc {
  id: string;
  organization_id: string;
  establishment_id: string;
  name: string;
  species: string;
  breed: string;
  age_years: number;
  gender: string;
  bio: string;
  temperament: string;
  photo_url: string;
  gallery_json: string;
  welfare_status: string;
  rest_until: string | null;
  max_daily_sessions: number;
  max_rider_weight_kg: number | null;
  restrictions_json: string;
  allowed_activities_json: string;
  documents_json: string;
  archived: number;
  is_demo: number;
  created_at: string;
}

export interface ExperienceDoc {
  id: string;
  organization_id: string;
  establishment_id: string;
  title: string;
  slug: string;
  category: string;
  species: string;
  short_summary: string;
  description: string;
  duration_minutes: number;
  price_cents: number;
  currency: string;
  max_participants: number;
  min_age: number;
  supervision_level: string;
  safety_requirements: string;
  participation_conditions: string;
  welfare_notes: string;
  cover_url: string;
  gallery_json: string;
  animal_ids_json: string;
  faq_json: string;
  status: string;
  featured: number;
  rating_avg: number;
  review_count: number;
  is_demo: number;
  created_at: string;
}

export interface AvailabilityDoc {
  id: string;
  experience_id: string;
  organization_id: string;
  date_iso: string;
  slot_time: string;
  capacity: number;
  booked_count: number;
  blocked_reason: string | null;
}

export interface BookingDoc {
  id: string;
  reference_code: string;
  organization_id: string;
  establishment_id: string;
  experience_id: string;
  customer_id: string;
  date_iso: string;
  slot_time: string;
  participants_count: number;
  participants_json: string;
  animal_ids_json: string;
  unit_price_cents: number;
  total_cents: number;
  commission_cents: number;
  status: string;
  payment_status: string;
  payment_mode: string;
  hold_expires_at: string | null;
  accepted_welfare_terms: number;
  customer_notes: string;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface PaymentDoc {
  id: string;
  booking_id: string;
  organization_id: string;
  customer_id: string;
  amount_cents: number;
  commission_cents: number;
  net_cents: number;
  currency: string;
  provider: string;
  provider_session_id: string | null;
  status: string;
  refunded_cents: number;
  created_at: string;
}

export interface ReviewDoc {
  id: string;
  booking_id: string;
  experience_id: string;
  establishment_id: string;
  customer_id: string;
  rating: number;
  title: string;
  comment: string;
  verified: number;
  created_at: string;
}

export interface NotificationDoc {
  id: string;
  user_id: string | null;
  organization_id: string | null;
  target_role: string | null;
  category: string;
  title: string;
  message: string;
  link: string;
  is_read: number;
  created_at: string;
}

export interface MessageDoc {
  id: string;
  booking_id: string | null;
  organization_id: string;
  sender_id: string;
  recipient_id: string;
  body: string;
  created_at: string;
}

export interface FavoriteDoc {
  id: string;
  user_id: string;
  experience_id: string;
  created_at: string;
}

export interface AuditLogDoc {
  id: string;
  actor_id: string | null;
  actor_role: string;
  organization_id: string | null;
  action: string;
  target_type: string;
  target_id: string;
  details_json: string;
  created_at: string;
}

export interface ContactInquiryDoc {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  created_at: string;
}

export interface NewsletterSubscriberDoc {
  id: string;
  email: string;
  created_at: string;
}

export type QueryFilter = Record<string, unknown>;
export type SortSpec = Record<string, 1 | -1>;
export type UpdateSpec<T> = {
  $set?: Partial<T>;
  $inc?: Partial<Record<keyof T, number>>;
};

export interface FindOptions {
  sort?: SortSpec;
  limit?: number;
  skip?: number;
}

export interface AsyncCollection<T extends { id?: string }> {
  findOne(filter: QueryFilter): Promise<T | null>;
  find(filter?: QueryFilter, options?: FindOptions): Promise<T[]>;
  countDocuments(filter?: QueryFilter): Promise<number>;
  insertOne(doc: T): Promise<void>;
  insertMany(docs: T[]): Promise<void>;
  updateOne(filter: QueryFilter, update: UpdateSpec<T>, options?: { upsert?: boolean }): Promise<void>;
  updateMany(filter: QueryFilter, update: UpdateSpec<T>): Promise<void>;
  deleteOne(filter: QueryFilter): Promise<void>;
  deleteMany(filter: QueryFilter): Promise<void>;
}

export type SlotReserveResult =
  | { ok: true; slot: AvailabilityDoc }
  | { ok: false; reason: 'NOT_FOUND' | 'BLOCKED' | 'CAPACITY'; slot?: AvailabilityDoc };

export interface AnimoraDatabase {
  engine: 'mongodb-atlas' | 'local-document-fallback';
  dbName: string;
  plans: AsyncCollection<PlanDoc>;
  organizations: AsyncCollection<OrganizationDoc>;
  establishments: AsyncCollection<EstablishmentDoc>;
  users: AsyncCollection<UserDoc>;
  sessions: AsyncCollection<SessionDoc>;
  animals: AsyncCollection<AnimalDoc>;
  experiences: AsyncCollection<ExperienceDoc>;
  availabilities: AsyncCollection<AvailabilityDoc>;
  bookings: AsyncCollection<BookingDoc>;
  payments: AsyncCollection<PaymentDoc>;
  reviews: AsyncCollection<ReviewDoc>;
  notifications: AsyncCollection<NotificationDoc>;
  messages: AsyncCollection<MessageDoc>;
  favorites: AsyncCollection<FavoriteDoc>;
  audit_logs: AsyncCollection<AuditLogDoc>;
  contact_inquiries: AsyncCollection<ContactInquiryDoc>;
  newsletter_subscribers: AsyncCollection<NewsletterSubscriberDoc>;
  reserveAvailabilitySlot(
    experienceId: string,
    dateIso: string,
    slotTime: string,
    participantsCount: number
  ): Promise<SlotReserveResult>;
  releaseAvailabilitySlot(
    experienceId: string,
    dateIso: string,
    slotTime: string,
    participantsCount: number
  ): Promise<void>;
  clearAllCollections(): Promise<void>;
  close(): Promise<void>;
}

let dbInstance: AnimoraDatabase | null = null;
let initPromise: Promise<AnimoraDatabase> | null = null;

// ============================================================================
// 1. Official MongoDB Atlas Driver Engine
// ============================================================================
function wrapMongoCollection<T extends Document & { id?: string }>(col: Collection<T>): AsyncCollection<T> {
  return {
    async findOne(filter: QueryFilter): Promise<T | null> {
      const doc = await col.findOne(filter as Filter<T>, { projection: { _id: 0 } });
      return (doc as T | null) ?? null;
    },
    async find(filter: QueryFilter = {}, options: FindOptions = {}): Promise<T[]> {
      let cursor = col.find(filter as Filter<T>, { projection: { _id: 0 } });
      if (options.sort) cursor = cursor.sort(options.sort as Sort);
      if (options.skip) cursor = cursor.skip(options.skip);
      if (options.limit) cursor = cursor.limit(options.limit);
      return (await cursor.toArray()) as T[];
    },
    async countDocuments(filter: QueryFilter = {}): Promise<number> {
      return col.countDocuments(filter as Filter<T>);
    },
    async insertOne(doc: T): Promise<void> {
      await col.insertOne({ ...doc } as any);
    },
    async insertMany(docs: T[]): Promise<void> {
      if (docs.length === 0) return;
      await col.insertMany(docs.map((d) => ({ ...d })) as any[]);
    },
    async updateOne(filter: QueryFilter, update: UpdateSpec<T>, options?: { upsert?: boolean }): Promise<void> {
      await col.updateOne(filter as Filter<T>, update as any, { upsert: Boolean(options?.upsert) });
    },
    async updateMany(filter: QueryFilter, update: UpdateSpec<T>): Promise<void> {
      await col.updateMany(filter as Filter<T>, update as any);
    },
    async deleteOne(filter: QueryFilter): Promise<void> {
      await col.deleteOne(filter as Filter<T>);
    },
    async deleteMany(filter: QueryFilter): Promise<void> {
      await col.deleteMany(filter as Filter<T>);
    },
  };
}

async function ensureMongoIndexes(db: Db): Promise<void> {
  await Promise.all([
    db.collection('plans').createIndex({ id: 1 }, { unique: true }),
    db.collection('organizations').createIndex({ id: 1 }, { unique: true }),
    db.collection('organizations').createIndex({ slug: 1 }, { unique: true }),
    db.collection('establishments').createIndex({ id: 1 }, { unique: true }),
    db.collection('establishments').createIndex({ slug: 1 }, { unique: true }),
    db.collection('establishments').createIndex({ organization_id: 1 }),
    db.collection('users').createIndex({ id: 1 }, { unique: true }),
    db.collection('users').createIndex({ email: 1 }, { unique: true }),
    db.collection('sessions').createIndex({ id: 1 }, { unique: true }),
    db.collection('animals').createIndex({ id: 1 }, { unique: true }),
    db.collection('animals').createIndex({ organization_id: 1 }),
    db.collection('experiences').createIndex({ id: 1 }, { unique: true }),
    db.collection('experiences').createIndex({ slug: 1 }, { unique: true }),
    db.collection('experiences').createIndex({ organization_id: 1 }),
    db.collection('experiences').createIndex({ category: 1 }),
    db.collection('availabilities').createIndex({ id: 1 }, { unique: true }),
    db.collection('availabilities').createIndex({ experience_id: 1, date_iso: 1, slot_time: 1 }, { unique: true }),
    db.collection('bookings').createIndex({ id: 1 }, { unique: true }),
    db.collection('bookings').createIndex({ reference_code: 1 }, { unique: true }),
    db.collection('bookings').createIndex({ organization_id: 1 }),
    db.collection('bookings').createIndex({ customer_id: 1 }),
    db.collection('payments').createIndex({ id: 1 }, { unique: true }),
    db.collection('reviews').createIndex({ id: 1 }, { unique: true }),
    db.collection('reviews').createIndex({ booking_id: 1 }, { unique: true }),
    db.collection('notifications').createIndex({ id: 1 }, { unique: true }),
    db.collection('notifications').createIndex({ user_id: 1, is_read: 1 }),
    db.collection('messages').createIndex({ id: 1 }, { unique: true }),
    db.collection('favorites').createIndex({ user_id: 1, experience_id: 1 }, { unique: true }),
    db.collection('audit_logs').createIndex({ id: 1 }, { unique: true }),
    db.collection('contact_inquiries').createIndex({ id: 1 }, { unique: true }),
    db.collection('newsletter_subscribers').createIndex({ email: 1 }, { unique: true }),
  ]);
}

async function createMongoAtlasDb(uri: string, dbName: string): Promise<AnimoraDatabase> {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10_000 });
  await client.connect();
  const mongoDb = client.db(dbName);
  await ensureMongoIndexes(mongoDb);

  const availCol = mongoDb.collection<AvailabilityDoc>('availabilities');

  return {
    engine: 'mongodb-atlas',
    dbName,
    plans: wrapMongoCollection(mongoDb.collection<PlanDoc>('plans')),
    organizations: wrapMongoCollection(mongoDb.collection<OrganizationDoc>('organizations')),
    establishments: wrapMongoCollection(mongoDb.collection<EstablishmentDoc>('establishments')),
    users: wrapMongoCollection(mongoDb.collection<UserDoc>('users')),
    sessions: wrapMongoCollection(mongoDb.collection<SessionDoc>('sessions')),
    animals: wrapMongoCollection(mongoDb.collection<AnimalDoc>('animals')),
    experiences: wrapMongoCollection(mongoDb.collection<ExperienceDoc>('experiences')),
    availabilities: wrapMongoCollection(availCol),
    bookings: wrapMongoCollection(mongoDb.collection<BookingDoc>('bookings')),
    payments: wrapMongoCollection(mongoDb.collection<PaymentDoc>('payments')),
    reviews: wrapMongoCollection(mongoDb.collection<ReviewDoc>('reviews')),
    notifications: wrapMongoCollection(mongoDb.collection<NotificationDoc>('notifications')),
    messages: wrapMongoCollection(mongoDb.collection<MessageDoc>('messages')),
    favorites: wrapMongoCollection(mongoDb.collection<FavoriteDoc>('favorites')),
    audit_logs: wrapMongoCollection(mongoDb.collection<AuditLogDoc>('audit_logs')),
    contact_inquiries: wrapMongoCollection(mongoDb.collection<ContactInquiryDoc>('contact_inquiries')),
    newsletter_subscribers: wrapMongoCollection(mongoDb.collection<NewsletterSubscriberDoc>('newsletter_subscribers')),

    async reserveAvailabilitySlot(experienceId, dateIso, slotTime, participantsCount) {
      const updated = await availCol.findOneAndUpdate(
        {
          experience_id: experienceId,
          date_iso: dateIso,
          slot_time: slotTime,
          blocked_reason: null,
          $expr: { $lte: [{ $add: ['$booked_count', participantsCount] }, '$capacity'] },
        } as Filter<AvailabilityDoc>,
        { $inc: { booked_count: participantsCount } },
        { returnDocument: 'after', projection: { _id: 0 } }
      );
      if (updated) {
        return { ok: true, slot: updated as AvailabilityDoc };
      }
      const existing = (await availCol.findOne(
        { experience_id: experienceId, date_iso: dateIso, slot_time: slotTime },
        { projection: { _id: 0 } }
      )) as AvailabilityDoc | null;
      if (!existing) return { ok: false, reason: 'NOT_FOUND' };
      if (existing.blocked_reason) return { ok: false, reason: 'BLOCKED', slot: existing };
      return { ok: false, reason: 'CAPACITY', slot: existing };
    },

    async releaseAvailabilitySlot(experienceId, dateIso, slotTime, participantsCount) {
      const slot = await availCol.findOne({ experience_id: experienceId, date_iso: dateIso, slot_time: slotTime });
      if (!slot) return;
      const nextBooked = Math.max(0, (slot.booked_count || 0) - participantsCount);
      await availCol.updateOne({ id: slot.id }, { $set: { booked_count: nextBooked } });
    },

    async clearAllCollections() {
      const names = [
        'audit_logs', 'notifications', 'messages', 'favorites', 'reviews', 'payments',
        'bookings', 'availabilities', 'experiences', 'animals', 'sessions', 'users',
        'establishments', 'organizations', 'plans', 'contact_inquiries', 'newsletter_subscribers',
      ];
      await Promise.all(names.map((n) => mongoDb.collection(n).deleteMany({})));
    },

    async close() {
      await client.close();
    },
  };
}

// ============================================================================
// 2. Local Document Fallback (used ONLY when MONGODB_URI is not yet configured)
// ============================================================================
function matchesFilter(doc: Record<string, unknown>, filter: QueryFilter): boolean {
  for (const [key, cond] of Object.entries(filter)) {
    if (key === '$or' && Array.isArray(cond)) {
      if (!cond.some((sub) => matchesFilter(doc, sub as QueryFilter))) return false;
      continue;
    }
    if (key === '$and' && Array.isArray(cond)) {
      if (!cond.every((sub) => matchesFilter(doc, sub as QueryFilter))) return false;
      continue;
    }
    const val = doc[key];
    if (cond !== null && typeof cond === 'object' && !Array.isArray(cond) && !(cond instanceof RegExp)) {
      const ops = cond as Record<string, unknown>;
      if ('$in' in ops && Array.isArray(ops.$in)) {
        if (!ops.$in.includes(val)) return false;
      }
      if ('$nin' in ops && Array.isArray(ops.$nin)) {
        if (ops.$nin.includes(val)) return false;
      }
      if ('$ne' in ops) {
        if (val === ops.$ne) return false;
      }
      if ('$gt' in ops && !((val as any) > (ops.$gt as any))) return false;
      if ('$gte' in ops && !((val as any) >= (ops.$gte as any))) return false;
      if ('$lt' in ops && !((val as any) < (ops.$lt as any))) return false;
      if ('$lte' in ops && !((val as any) <= (ops.$lte as any))) return false;
      if ('$regex' in ops) {
        const pattern = ops.$regex instanceof RegExp ? ops.$regex : new RegExp(String(ops.$regex), String(ops.$options || ''));
        if (!pattern.test(String(val ?? ''))) return false;
      }
    } else if (cond instanceof RegExp) {
      if (!cond.test(String(val ?? ''))) return false;
    } else {
      if ((val ?? null) !== (cond ?? null)) return false;
    }
  }
  return true;
}

function applyUpdate<T extends Record<string, unknown>>(doc: T, update: UpdateSpec<T>): T {
  const next: Record<string, unknown> = { ...doc };
  if (update.$set) {
    for (const [k, v] of Object.entries(update.$set)) {
      next[k] = v;
    }
  }
  if (update.$inc) {
    for (const [k, v] of Object.entries(update.$inc)) {
      next[k] = Number(next[k] || 0) + Number(v || 0);
    }
  }
  return next as T;
}

function getLocalDbPath(): string {
  if (process.env.ANIMORA_DB_PATH) return process.env.ANIMORA_DB_PATH;
  const dataDir = path.resolve(process.cwd(), 'data');
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  return path.join(dataDir, 'animora.db');
}

function createLocalDocumentDb(): AnimoraDatabase {
  const sqlite = new DatabaseSync(getLocalDbPath());
  sqlite.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS mongo_docs (
      col TEXT NOT NULL,
      doc_id TEXT NOT NULL,
      doc_json TEXT NOT NULL,
      PRIMARY KEY (col, doc_id)
    );
    CREATE INDEX IF NOT EXISTS idx_mongo_docs_col ON mongo_docs(col);
  `);

  const stmtAll = sqlite.prepare('SELECT doc_id, doc_json FROM mongo_docs WHERE col = ?');
  const stmtPut = sqlite.prepare(
    'INSERT INTO mongo_docs (col, doc_id, doc_json) VALUES (?, ?, ?) ON CONFLICT(col, doc_id) DO UPDATE SET doc_json = excluded.doc_json'
  );
  const stmtDel = sqlite.prepare('DELETE FROM mongo_docs WHERE col = ? AND doc_id = ?');
  const stmtDelCol = sqlite.prepare('DELETE FROM mongo_docs WHERE col = ?');

  function loadAll<T>(col: string): T[] {
    const rows = stmtAll.all(col) as { doc_id: string; doc_json: string }[];
    return rows.map((r) => JSON.parse(r.doc_json) as T);
  }

  function wrapLocal<T extends { id?: string }>(colName: string): AsyncCollection<T> {
    return {
      async findOne(filter: QueryFilter): Promise<T | null> {
        const docs = loadAll<T>(colName);
        return docs.find((d) => matchesFilter(d as Record<string, unknown>, filter)) ?? null;
      },
      async find(filter: QueryFilter = {}, options: FindOptions = {}): Promise<T[]> {
        let docs = loadAll<T>(colName).filter((d) => matchesFilter(d as Record<string, unknown>, filter));
        if (options.sort) {
          const entries = Object.entries(options.sort);
          docs.sort((a, b) => {
            for (const [field, dir] of entries) {
              const av = (a as Record<string, unknown>)[field];
              const bv = (b as Record<string, unknown>)[field];
              if (av === bv) continue;
              if (av === undefined || av === null) return 1;
              if (bv === undefined || bv === null) return -1;
              return av < bv ? -dir : dir;
            }
            return 0;
          });
        }
        if (options.skip) docs = docs.slice(options.skip);
        if (options.limit) docs = docs.slice(0, options.limit);
        return docs;
      },
      async countDocuments(filter: QueryFilter = {}): Promise<number> {
        const docs = loadAll<T>(colName);
        return docs.filter((d) => matchesFilter(d as Record<string, unknown>, filter)).length;
      },
      async insertOne(doc: T): Promise<void> {
        const docId = String(doc.id || crypto.randomUUID());
        stmtPut.run(colName, docId, JSON.stringify({ ...doc, id: docId }));
      },
      async insertMany(docs: T[]): Promise<void> {
        if (docs.length === 0) return;
        sqlite.exec('BEGIN IMMEDIATE');
        try {
          for (const d of docs) {
            const docId = String(d.id || crypto.randomUUID());
            stmtPut.run(colName, docId, JSON.stringify({ ...d, id: docId }));
          }
          sqlite.exec('COMMIT');
        } catch (err) {
          sqlite.exec('ROLLBACK');
          throw err;
        }
      },
      async updateOne(filter: QueryFilter, update: UpdateSpec<T>, options?: { upsert?: boolean }): Promise<void> {
        const docs = loadAll<T>(colName);
        const existing = docs.find((d) => matchesFilter(d as Record<string, unknown>, filter));
        if (!existing) {
          if (options?.upsert) {
            const base = { ...filter } as Record<string, unknown>;
            const next = applyUpdate(base, update as UpdateSpec<Record<string, unknown>>);
            const docId = String(next.id || crypto.randomUUID());
            stmtPut.run(colName, docId, JSON.stringify({ ...next, id: docId }));
          }
          return;
        }
        const next = applyUpdate(existing as Record<string, unknown>, update as UpdateSpec<Record<string, unknown>>);
        stmtPut.run(colName, String(existing.id), JSON.stringify(next));
      },
      async updateMany(filter: QueryFilter, update: UpdateSpec<T>): Promise<void> {
        const docs = loadAll<T>(colName).filter((d) => matchesFilter(d as Record<string, unknown>, filter));
        for (const existing of docs) {
          const next = applyUpdate(existing as Record<string, unknown>, update as UpdateSpec<Record<string, unknown>>);
          stmtPut.run(colName, String(existing.id), JSON.stringify(next));
        }
      },
      async deleteOne(filter: QueryFilter): Promise<void> {
        const docs = loadAll<T>(colName);
        const existing = docs.find((d) => matchesFilter(d as Record<string, unknown>, filter));
        if (existing) stmtDel.run(colName, String(existing.id));
      },
      async deleteMany(filter: QueryFilter): Promise<void> {
        if (Object.keys(filter).length === 0) {
          stmtDelCol.run(colName);
          return;
        }
        const docs = loadAll<T>(colName).filter((d) => matchesFilter(d as Record<string, unknown>, filter));
        for (const existing of docs) {
          stmtDel.run(colName, String(existing.id));
        }
      },
    };
  }

  return {
    engine: 'local-document-fallback',
    dbName: 'animora_local_fallback',
    plans: wrapLocal<PlanDoc>('plans'),
    organizations: wrapLocal<OrganizationDoc>('organizations'),
    establishments: wrapLocal<EstablishmentDoc>('establishments'),
    users: wrapLocal<UserDoc>('users'),
    sessions: wrapLocal<SessionDoc>('sessions'),
    animals: wrapLocal<AnimalDoc>('animals'),
    experiences: wrapLocal<ExperienceDoc>('experiences'),
    availabilities: wrapLocal<AvailabilityDoc>('availabilities'),
    bookings: wrapLocal<BookingDoc>('bookings'),
    payments: wrapLocal<PaymentDoc>('payments'),
    reviews: wrapLocal<ReviewDoc>('reviews'),
    notifications: wrapLocal<NotificationDoc>('notifications'),
    messages: wrapLocal<MessageDoc>('messages'),
    favorites: wrapLocal<FavoriteDoc>('favorites'),
    audit_logs: wrapLocal<AuditLogDoc>('audit_logs'),
    contact_inquiries: wrapLocal<ContactInquiryDoc>('contact_inquiries'),
    newsletter_subscribers: wrapLocal<NewsletterSubscriberDoc>('newsletter_subscribers'),

    async reserveAvailabilitySlot(experienceId, dateIso, slotTime, participantsCount) {
      sqlite.exec('BEGIN IMMEDIATE');
      try {
        const docs = loadAll<AvailabilityDoc>('availabilities');
        const slot = docs.find(
          (s) => s.experience_id === experienceId && s.date_iso === dateIso && s.slot_time === slotTime
        );
        if (!slot) {
          sqlite.exec('ROLLBACK');
          return { ok: false, reason: 'NOT_FOUND' };
        }
        if (slot.blocked_reason) {
          sqlite.exec('ROLLBACK');
          return { ok: false, reason: 'BLOCKED', slot };
        }
        if (slot.booked_count + participantsCount > slot.capacity) {
          sqlite.exec('ROLLBACK');
          return { ok: false, reason: 'CAPACITY', slot };
        }
        const updated = { ...slot, booked_count: slot.booked_count + participantsCount };
        stmtPut.run('availabilities', slot.id, JSON.stringify(updated));
        sqlite.exec('COMMIT');
        return { ok: true, slot: updated };
      } catch (err) {
        sqlite.exec('ROLLBACK');
        throw err;
      }
    },

    async releaseAvailabilitySlot(experienceId, dateIso, slotTime, participantsCount) {
      sqlite.exec('BEGIN IMMEDIATE');
      try {
        const docs = loadAll<AvailabilityDoc>('availabilities');
        const slot = docs.find(
          (s) => s.experience_id === experienceId && s.date_iso === dateIso && s.slot_time === slotTime
        );
        if (slot) {
          const updated = { ...slot, booked_count: Math.max(0, slot.booked_count - participantsCount) };
          stmtPut.run('availabilities', slot.id, JSON.stringify(updated));
        }
        sqlite.exec('COMMIT');
      } catch (err) {
        sqlite.exec('ROLLBACK');
        throw err;
      }
    },

    async clearAllCollections() {
      sqlite.exec('DELETE FROM mongo_docs');
    },

    async close() {
      try {
        sqlite.close();
      } catch {
        // ignore close errors
      }
    },
  };
}

export async function initDb(): Promise<AnimoraDatabase> {
  if (dbInstance) return dbInstance;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const uri = (process.env.MONGODB_URI || '').trim();
    const dbName = (process.env.MONGODB_DB_NAME || 'animora').trim() || 'animora';
    if (uri) {
      const mongo = await createMongoAtlasDb(uri, dbName);
      console.log(`[ANIMORA DB] Connecté à MongoDB Atlas (base : ${dbName})`);
      dbInstance = mongo;
      return mongo;
    }
    const local = createLocalDocumentDb();
    console.log('[ANIMORA DB] MONGODB_URI non défini — utilisation du stockage document local de secours.');
    dbInstance = local;
    return local;
  })();

  try {
    return await initPromise;
  } finally {
    initPromise = null;
  }
}

export function getDb(): AnimoraDatabase {
  if (!dbInstance) {
    throw new Error('Base de données non initialisée. Appelez initDb() au démarrage du serveur.');
  }
  return dbInstance;
}

export async function resetDbInstance(): Promise<void> {
  if (dbInstance) {
    await dbInstance.close();
    dbInstance = null;
  }
  initPromise = null;
}
