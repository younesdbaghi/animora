export type Role = 'LOCATEUR' | 'CLIENT';

export interface GuideProgress {
  completed: boolean;
  skipped: boolean;
  currentStep: number;
  maxStepReached: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  organizationId: string | null;
  establishmentId: string | null;
  status: 'ACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION';
  emailVerified: boolean;
  permissions: string[];
  languagePref?: 'fr' | 'en';
  guideProgress?: GuideProgress;
}

export interface ExperienceSummary {
  id: string;
  slug: string;
  title: string;
  category: string;
  species: string;
  shortSummary: string;
  durationMinutes: number;
  priceCents: number;
  currency: string;
  maxParticipants: number;
  minAge: number;
  supervisionLevel: string;
  coverUrl: string;
  featured: boolean;
  ratingAvg: number;
  reviewCount: number;
  remainingSpots: number;
  isFavorite: boolean;
  establishment: {
    id: string;
    name: string;
    slug: string;
    city: string;
    region: string;
    verified: boolean;
  };
}

export interface AnimalPublic {
  id: string;
  name: string;
  species: string;
  breed: string;
  ageYears: number;
  gender: string;
  bio: string;
  temperament: string;
  photoUrl: string;
  welfareStatus: 'AVAILABLE' | 'RESTING' | 'MEDICAL_HOLD' | 'RESTRICTED' | 'RETIRED';
  restUntil: string | null;
  maxRiderWeightKg: number | null;
  restrictions: string[];
  establishmentName?: string;
  establishmentSlug?: string;
  city?: string;
}

export interface AvailabilitySlot {
  id: string;
  dateIso: string;
  slotTime: string;
  capacity: number;
  bookedCount: number;
  remaining: number;
  blockedReason: string | null;
}

export interface NotificationItem {
  id: string;
  category: string;
  title: string;
  message: string;
  link: string;
  isRead?: boolean;
  is_read?: number;
  createdAt?: string;
  created_at?: string;
}

export function formatEuro(cents: number, lang: 'fr' | 'en' = 'fr'): string {
  return new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-IE', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}

export function formatDateLocalized(dateIso: string, lang: 'fr' | 'en' = 'fr'): string {
  if (!dateIso) return '—';
  const parsed = new Date(dateIso.length === 10 ? `${dateIso}T12:00:00` : dateIso);
  if (Number.isNaN(parsed.getTime())) return dateIso;
  return new Intl.DateTimeFormat(lang === 'fr' ? 'fr-FR' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}
