import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { getDb } from '../db/database.ts';
import { AuthUser, GuideProgress, Permission, ROLE_PERMISSIONS, Role } from '../types.ts';

const JWT_SECRET = process.env.JWT_SECRET || 'animora-dev-secret-2026-change-in-prod';
const ACCESS_COOKIE = 'animora_access';
const REFRESH_COOKIE = 'animora_refresh';

export interface AuthedRequest extends Request {
  user?: AuthUser;
  sessionId?: string;
}

export function hashPassword(plain: string): string {
  return bcrypt.hashSync(plain, 10);
}

export function verifyPassword(plain: string, hash: string): boolean {
  return bcrypt.compareSync(plain, hash);
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export async function issueSessionCookies(
  res: Response,
  user: AuthUser,
  userAgent = '',
  isSecure = false
): Promise<{ sessionId: string }> {
  const db = getDb();
  const sessionId = crypto.randomUUID();
  const refreshRaw = crypto.randomBytes(32).toString('hex');
  const refreshHash = hashToken(refreshRaw);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  await db.sessions.insertOne({
    id: sessionId,
    user_id: user.id,
    refresh_token_hash: refreshHash,
    user_agent: userAgent.slice(0, 200),
    revoked: 0,
    expires_at: expiresAt,
    created_at: new Date().toISOString(),
  });

  const accessToken = jwt.sign(
    {
      sub: user.id,
      sid: sessionId,
      role: user.role,
      orgId: user.organizationId,
      estId: user.establishmentId,
    },
    JWT_SECRET,
    { expiresIn: '2h' }
  );

  const cookieOpts = {
    httpOnly: true,
    sameSite: (isSecure ? 'none' : 'lax') as 'none' | 'lax',
    secure: isSecure,
    path: '/',
  };

  res.cookie(ACCESS_COOKIE, accessToken, { ...cookieOpts, maxAge: 2 * 60 * 60 * 1000 });
  res.cookie(REFRESH_COOKIE, `${sessionId}.${refreshRaw}`, { ...cookieOpts, maxAge: 7 * 24 * 60 * 60 * 1000 });

  return { sessionId };
}

export function clearSessionCookies(res: Response, isSecure = false): void {
  const cookieOpts = {
    httpOnly: true,
    sameSite: (isSecure ? 'none' : 'lax') as 'none' | 'lax',
    secure: isSecure,
    path: '/',
  };
  res.clearCookie(ACCESS_COOKIE, cookieOpts);
  res.clearCookie(REFRESH_COOKIE, cookieOpts);
}

const DEFAULT_GUIDE_PROGRESS: GuideProgress = {
  completed: false,
  skipped: false,
  currentStep: 1,
  maxStepReached: 1,
};

export async function loadAuthUserById(userId: string): Promise<AuthUser | null> {
  const db = getDb();
  const row = await db.users.findOne({ id: userId });

  if (!row || row.status === 'SUSPENDED') {
    return null;
  }

  const rawRole = row.role as string;
  if (rawRole !== 'LOCATEUR' && rawRole !== 'CLIENT') {
    return null;
  }
  const role: Role = rawRole;

  let customPerms: Permission[] = [];
  try {
    customPerms = JSON.parse(row.permissions_json || '[]');
  } catch {
    customPerms = [];
  }
  const basePerms = ROLE_PERMISSIONS[role] || [];
  const permissions = Array.from(new Set([...basePerms, ...customPerms])) as Permission[];

  let guideProgress: GuideProgress = { ...DEFAULT_GUIDE_PROGRESS };
  try {
    const parsedGuide = JSON.parse(row.guide_progress_json || '{}') as Partial<GuideProgress>;
    guideProgress = {
      completed: Boolean(parsedGuide.completed),
      skipped: Boolean(parsedGuide.skipped),
      currentStep: typeof parsedGuide.currentStep === 'number' ? Math.max(1, Math.min(5, parsedGuide.currentStep)) : 1,
      maxStepReached: typeof parsedGuide.maxStepReached === 'number' ? Math.max(1, Math.min(5, parsedGuide.maxStepReached)) : 1,
      updatedAt: parsedGuide.updatedAt,
    };
  } catch {
    guideProgress = { ...DEFAULT_GUIDE_PROGRESS };
  }

  const languagePref = row.language_pref === 'en' ? 'en' : 'fr';

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone || '',
    role,
    organizationId: row.organization_id || null,
    establishmentId: row.establishment_id || null,
    status: row.status as AuthUser['status'],
    emailVerified: Boolean(row.email_verified),
    permissions,
    languagePref,
    guideProgress,
  };
}

export async function attachOptionalAuth(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const db = getDb();
    const token = req.cookies?.[ACCESS_COOKIE] as string | undefined;

    if (token) {
      try {
        const payload = jwt.verify(token, JWT_SECRET) as { sub: string; sid: string };
        const sess = await db.sessions.findOne({ id: payload.sid });
        if (sess && !sess.revoked && new Date(sess.expires_at).getTime() > Date.now()) {
          const user = await loadAuthUserById(payload.sub);
          if (user) {
            req.user = user;
            req.sessionId = sess.id;
            return next();
          }
        }
      } catch {
        // fall through to refresh token rotation
      }
    }

    const refreshCookie = req.cookies?.[REFRESH_COOKIE] as string | undefined;
    if (refreshCookie && refreshCookie.includes('.')) {
      const [sid, raw] = refreshCookie.split('.');
      const sess = await db.sessions.findOne({ id: sid });

      if (sess && !sess.revoked && new Date(sess.expires_at).getTime() > Date.now() && sess.refresh_token_hash === hashToken(raw)) {
        const user = await loadAuthUserById(sess.user_id);
        if (user) {
          await db.sessions.updateOne({ id: sess.id }, { $set: { revoked: 1 } });
          const isSecure = Boolean(req.secure || req.headers['x-forwarded-proto'] === 'https');
          const { sessionId } = await issueSessionCookies(res, user, req.headers['user-agent'] || '', isSecure);
          req.user = user;
          req.sessionId = sessionId;
          return next();
        }
      }
    }

    next();
  } catch (err) {
    next(err);
  }
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentification requise / Authentication required' });
    return;
  }
  next();
}

export function requireRole(...roles: Role[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentification requise / Authentication required' });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: 'Accès refusé : rôle insuffisant / Forbidden: insufficient role privileges' });
      return;
    }
    next();
  };
}

export function requirePermission(...perms: Permission[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentification requise / Authentication required' });
      return;
    }
    const hasAll = perms.every((p) => req.user!.permissions.includes(p));
    if (!hasAll) {
      res.status(403).json({ error: 'Accès refusé : permission manquante / Forbidden: missing permission' });
      return;
    }
    next();
  };
}

export function enforceTenantIsolation(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentification requise / Authentication required' });
    return;
  }
  if (req.user.role !== 'LOCATEUR' || !req.user.organizationId) {
    res.status(403).json({ error: 'Accès refusé : espace réservé aux Locateurs vérifiés / Forbidden: Locateur tenant context required' });
    return;
  }
  next();
}

export async function writeAuditLog(params: {
  actorId: string | null;
  actorRole: string;
  organizationId: string | null;
  action: string;
  targetType: string;
  targetId: string;
  details?: Record<string, unknown>;
}): Promise<void> {
  const db = getDb();
  await db.audit_logs.insertOne({
    id: crypto.randomUUID(),
    actor_id: params.actorId,
    actor_role: params.actorRole,
    organization_id: params.organizationId,
    action: params.action,
    target_type: params.targetType,
    target_id: params.targetId,
    details_json: JSON.stringify(params.details || {}),
    created_at: new Date().toISOString(),
  });
}
