export type Role = 'LOCATEUR' | 'CLIENT';

export type Permission =
  | 'org:manage'
  | 'establishment:manage'
  | 'animal:read'
  | 'animal:write'
  | 'experience:read'
  | 'experience:write'
  | 'availability:manage'
  | 'booking:read'
  | 'booking:manage'
  | 'booking:create'
  | 'review:read'
  | 'review:write'
  | 'favorite:write'
  | 'finance:read';

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  LOCATEUR: [
    'org:manage',
    'establishment:manage',
    'animal:read',
    'animal:write',
    'experience:read',
    'experience:write',
    'availability:manage',
    'booking:read',
    'booking:manage',
    'review:read',
    'finance:read',
  ],
  CLIENT: [
    'experience:read',
    'booking:create',
    'favorite:write',
    'review:write',
  ],
};

export type BookingStatus =
  | 'DRAFT'
  | 'PENDING'
  | 'CONFIRMED'
  | 'PAID'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'REFUNDED'
  | 'REJECTED';

export type AnimalWelfareStatus =
  | 'AVAILABLE'
  | 'RESTING'
  | 'MEDICAL_HOLD'
  | 'RESTRICTED'
  | 'RETIRED';

export interface GuideProgress {
  completed: boolean;
  skipped: boolean;
  currentStep: number;
  maxStepReached: number;
  updatedAt?: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  organizationId: string | null;
  establishmentId: string | null;
  status: 'ACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION';
  emailVerified: boolean;
  permissions: Permission[];
  languagePref: 'fr' | 'en';
  guideProgress: GuideProgress;
}
