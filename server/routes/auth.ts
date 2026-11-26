import { Router, type NextFunction, type Request, type Response } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { getDb } from '../db/database.ts';
import {
  AuthedRequest,
  clearSessionCookies,
  hashPassword,
  issueSessionCookies,
  loadAuthUserById,
  requireAuth,
  verifyPassword,
  writeAuditLog,
} from '../middleware/auth.ts';
import { dispatchNotification } from '../services/realtime.ts';

const router = Router();

const wrap =
  (fn: (req: AuthedRequest, res: Response, next: NextFunction) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) => {
    fn(req as AuthedRequest, res, next).catch(next);
  };

const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().toLowerCase(),
  phone: z.string().trim().max(40).optional().default(''),
  password: z.string().min(8).max(128),
  accountType: z.enum(['CLIENT', 'LOCATEUR']).optional().default('CLIENT'),
  organizationName: z.string().trim().max(120).optional(),
  city: z.string().trim().max(80).optional(),
  languagePref: z.enum(['fr', 'en']).optional().default('fr'),
});

router.post(
  '/register',
  wrap(async (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Données d’inscription invalides / Invalid registration data', details: parsed.error.flatten() });
      return;
    }

    const db = getDb();
    const { name, email, phone, password, accountType, organizationName, city, languagePref } = parsed.data;
    const existing = await db.users.findOne({ email });
    if (existing) {
      res.status(409).json({ error: 'Un compte existe déjà avec cet e-mail / An account with this email already exists' });
      return;
    }

    const userId = crypto.randomUUID();
    const verifyToken = crypto.randomBytes(20).toString('hex');
    const now = new Date().toISOString();
    const pwdHash = hashPassword(password);

    let orgId: string | null = null;
    let estId: string | null = null;

    if (accountType === 'LOCATEUR') {
      const orgName = organizationName && organizationName.length >= 2 ? organizationName : `Domaine ${name}`;
      orgId = crypto.randomUUID();
      estId = crypto.randomUUID();
      const orgSlug = `${orgName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${orgId.slice(0, 6)}`;
      const estSlug = `${orgSlug}-est`;

      await db.organizations.insertOne({
        id: orgId,
        name: orgName,
        slug: orgSlug,
        plan_id: 'plan-essential',
        subscription_status: 'ACTIVE',
        commission_bps: 1200,
        legal_name: orgName,
        registration_number: `REG-${orgId.slice(0, 8).toUpperCase()}`,
        country: 'France',
        status: 'ACTIVE',
        is_demo: 0,
        created_at: now,
      });

      await db.establishments.insertOne({
        id: estId,
        organization_id: orgId,
        name: orgName,
        slug: estSlug,
        tagline: 'Sanctuaire & expériences animalières responsables',
        description: 'Établissement partenaire proposant des rencontres encadrées dans le respect du rythme des animaux.',
        category: 'Equestrian Sanctuary',
        location_city: city || 'Annecy',
        location_region: 'France',
        location_country: 'France',
        address: city || 'France',
        latitude: 46.2,
        longitude: 2.2,
        logo_url: '/assets/aistudio/image_ee91f9ef.png',
        cover_url: '/src/assets/images/exp_educational_farm_1795174330241.jpg',
        gallery_json: '[]',
        opening_hours: 'Mer - Dim · 09:00 - 17:30',
        contact_email: email,
        contact_phone: phone || '',
        welfare_charter: 'Engagé pour la Charte de Bien-Être Animal ANIMORA.',
        verification_status: 'VERIFIED',
        verified_badge: 1,
        documents_json: '[]',
        rating_avg: 0,
        review_count: 0,
        status: 'ACTIVE',
        is_demo: 0,
        created_at: now,
      });
    }

    const defaultGuide = JSON.stringify({ completed: false, skipped: false, currentStep: 1, maxStepReached: 1 });
    await db.users.insertOne({
      id: userId,
      name,
      email,
      phone,
      password_hash: pwdHash,
      role: accountType,
      organization_id: orgId,
      establishment_id: estId,
      status: 'ACTIVE',
      email_verified: 0,
      verification_token: verifyToken,
      reset_token: null,
      reset_expires_at: null,
      permissions_json: '[]',
      avatar_url: '',
      language_pref: languagePref,
      guide_progress_json: defaultGuide,
      last_login_at: now,
      is_demo: 0,
      created_at: now,
    });

    const user = (await loadAuthUserById(userId))!;
    const isSecure = Boolean(req.secure || req.headers['x-forwarded-proto'] === 'https');
    await issueSessionCookies(res, user, req.headers['user-agent'] || '', isSecure);

    await writeAuditLog({
      actorId: userId,
      actorRole: user.role,
      organizationId: orgId,
      action: 'USER_REGISTERED',
      targetType: 'USER',
      targetId: userId,
      details: { accountType },
    });

    await dispatchNotification({
      userId,
      category: 'SYSTEM',
      title: languagePref === 'fr' ? 'Bienvenue sur ANIMORA' : 'Welcome to ANIMORA',
      message:
        accountType === 'LOCATEUR'
          ? 'Votre espace Locateur est prêt. Complétez votre établissement et publiez votre première expérience.'
          : 'Votre compte Client est prêt. Explorez nos sanctuaires et enregistrez vos expériences favorites.',
      link: '/dashboard',
    });

    res.status(201).json({
      user,
      verificationToken: verifyToken,
      message: 'Compte créé avec succès. Vérifiez votre e-mail pour confirmer votre adresse.',
    });
  })
);

const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1),
});

router.post(
  '/login',
  wrap(async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'E-mail et mot de passe valides requis / Valid email and password required' });
      return;
    }

    const db = getDb();
    const { email, password } = parsed.data;
    const row = await db.users.findOne({ email });

    if (!row || !verifyPassword(password, row.password_hash) || (row.role !== 'LOCATEUR' && row.role !== 'CLIENT')) {
      res.status(401).json({ error: 'Identifiants invalides / Invalid email or password' });
      return;
    }

    if (row.status === 'SUSPENDED') {
      res.status(403).json({ error: 'Ce compte est suspendu / Account suspended' });
      return;
    }

    await db.users.updateOne({ id: row.id }, { $set: { last_login_at: new Date().toISOString() } });
    const user = (await loadAuthUserById(row.id))!;
    const isSecure = Boolean(req.secure || req.headers['x-forwarded-proto'] === 'https');
    await issueSessionCookies(res, user, req.headers['user-agent'] || '', isSecure);

    await writeAuditLog({
      actorId: user.id,
      actorRole: user.role,
      organizationId: user.organizationId,
      action: 'USER_LOGIN',
      targetType: 'USER',
      targetId: user.id,
    });

    res.json({ user });
  })
);

router.post(
  '/demo-login',
  wrap(async (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!email) {
      res.status(400).json({ error: 'E-mail de démonstration requis' });
      return;
    }
    const db = getDb();
    const row = await db.users.findOne({ email });

    if (!row || !row.is_demo || row.status === 'SUSPENDED' || (row.role !== 'LOCATEUR' && row.role !== 'CLIENT')) {
      res.status(404).json({ error: 'Compte de démonstration introuvable' });
      return;
    }

    await db.users.updateOne({ id: row.id }, { $set: { last_login_at: new Date().toISOString() } });
    const user = (await loadAuthUserById(row.id))!;
    const isSecure = Boolean(req.secure || req.headers['x-forwarded-proto'] === 'https');
    await issueSessionCookies(res, user, req.headers['user-agent'] || '', isSecure);
    res.json({ user });
  })
);

router.post(
  '/logout',
  wrap(async (req, res) => {
    const db = getDb();
    if (req.sessionId) {
      await db.sessions.updateOne({ id: req.sessionId }, { $set: { revoked: 1 } });
    }
    const isSecure = Boolean(req.secure || req.headers['x-forwarded-proto'] === 'https');
    clearSessionCookies(res, isSecure);
    res.json({ ok: true });
  })
);

router.get('/me', (req: AuthedRequest, res) => {
  if (!req.user) {
    res.status(401).json({ error: 'Non authentifié / Not authenticated' });
    return;
  }
  res.json({ user: req.user });
});

const handleProfileUpdate = wrap(async (req, res) => {
  const schema = z.object({
    name: z.string().trim().min(2).max(100),
    phone: z.string().trim().max(40).optional().default(''),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Informations de profil invalides' });
    return;
  }
  const db = getDb();
  await db.users.updateOne({ id: req.user!.id }, { $set: { name: parsed.data.name, phone: parsed.data.phone } });
  const updated = (await loadAuthUserById(req.user!.id))!;
  res.json({ user: updated });
});

router.patch('/profile', requireAuth, handleProfileUpdate);
router.patch('/me', requireAuth, handleProfileUpdate);

router.patch(
  '/preferences',
  requireAuth,
  wrap(async (req, res) => {
    const schema = z.object({
      languagePref: z.enum(['fr', 'en']).optional(),
      guideProgress: z
        .object({
          completed: z.boolean(),
          skipped: z.boolean(),
          currentStep: z.number().int().min(1).max(5),
          maxStepReached: z.number().int().min(1).max(5),
        })
        .optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Préférences invalides / Invalid preferences' });
      return;
    }

    const db = getDb();
    const updates: Record<string, string> = {};
    if (parsed.data.languagePref) {
      updates.language_pref = parsed.data.languagePref;
    }
    if (parsed.data.guideProgress) {
      updates.guide_progress_json = JSON.stringify({
        ...parsed.data.guideProgress,
        updatedAt: new Date().toISOString(),
      });
    }
    if (Object.keys(updates).length > 0) {
      await db.users.updateOne({ id: req.user!.id }, { $set: updates });
    }
    const updated = (await loadAuthUserById(req.user!.id))!;
    res.json({ user: updated });
  })
);

router.post(
  '/forgot-password',
  wrap(async (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!email) {
      res.status(400).json({ error: 'E-mail requis / Email is required' });
      return;
    }
    const db = getDb();
    const user = await db.users.findOne({ email });
    let resetToken: string | null = null;
    if (user) {
      resetToken = crypto.randomBytes(20).toString('hex');
      const expires = new Date(Date.now() + 60 * 60 * 1000).toISOString();
      await db.users.updateOne({ id: user.id }, { $set: { reset_token: resetToken, reset_expires_at: expires } });
    }
    res.json({
      ok: true,
      message: 'Si un compte correspond à cet e-mail, les instructions de réinitialisation ont été générées.',
      ...(process.env.NODE_ENV !== 'production' && resetToken ? { previewResetToken: resetToken } : {}),
    });
  })
);

const resetSchema = z.object({
  token: z.string().min(10),
  password: z.string().min(8).max(128),
});

router.post(
  '/reset-password',
  wrap(async (req, res) => {
    const parsed = resetSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Jeton et mot de passe valide (8 car. min) requis' });
      return;
    }
    const db = getDb();
    const row = await db.users.findOne({ reset_token: parsed.data.token });

    if (!row || !row.reset_expires_at || new Date(row.reset_expires_at).getTime() < Date.now()) {
      res.status(400).json({ error: 'Jeton invalide ou expiré / Invalid or expired reset token' });
      return;
    }

    const newHash = hashPassword(parsed.data.password);
    await db.users.updateOne(
      { id: row.id },
      { $set: { password_hash: newHash, reset_token: null, reset_expires_at: null } }
    );
    await db.sessions.updateMany({ user_id: row.id }, { $set: { revoked: 1 } });

    res.json({ ok: true, message: 'Mot de passe mis à jour. Vous pouvez maintenant vous connecter.' });
  })
);

router.post(
  '/verify-email',
  wrap(async (req, res) => {
    const token = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    if (!token) {
      res.status(400).json({ error: 'Jeton de vérification requis' });
      return;
    }
    const db = getDb();
    const row = await db.users.findOne({ verification_token: token });
    if (!row) {
      res.status(400).json({ error: 'Jeton de vérification invalide' });
      return;
    }
    await db.users.updateOne({ id: row.id }, { $set: { email_verified: 1, verification_token: null } });
    res.json({ ok: true, message: 'Adresse e-mail vérifiée avec succès.' });
  })
);

router.post(
  '/change-password',
  requireAuth,
  wrap(async (req, res) => {
    const schema = z.object({
      currentPassword: z.string().min(1),
      newPassword: z.string().min(8).max(128),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Le nouveau mot de passe doit contenir au moins 8 caractères' });
      return;
    }
    const db = getDb();
    const row = await db.users.findOne({ id: req.user!.id });
    if (!row || !verifyPassword(parsed.data.currentPassword, row.password_hash)) {
      res.status(400).json({ error: 'Mot de passe actuel incorrect' });
      return;
    }
    await db.users.updateOne({ id: req.user!.id }, { $set: { password_hash: hashPassword(parsed.data.newPassword) } });
    res.json({ ok: true, message: 'Mot de passe mis à jour avec succès.' });
  })
);

router.get(
  '/notifications',
  requireAuth,
  wrap(async (req, res) => {
    const db = getDb();
    const user = req.user!;
    const category = typeof req.query.category === 'string' ? req.query.category : '';
    const unreadOnly = req.query.unread === 'true';

    const orClauses: Record<string, unknown>[] = [{ user_id: user.id }];
    if (user.organizationId) {
      orClauses.push({
        organization_id: user.organizationId,
        $or: [{ target_role: null }, { target_role: user.role }],
      });
    }
    orClauses.push({ user_id: null, organization_id: null, target_role: user.role });

    const filter: Record<string, unknown> = { $or: orClauses };
    if (category && category !== 'ALL') filter.category = category;
    if (unreadOnly) filter.is_read = 0;

    const notifications = await db.notifications.find(filter, { sort: { created_at: -1 }, limit: 60 });
    res.json({ notifications });
  })
);

router.patch(
  '/notifications/:id/read',
  requireAuth,
  wrap(async (req, res) => {
    const db = getDb();
    const user = req.user!;
    const notif = await db.notifications.findOne({ id: req.params.id });
    if (
      notif &&
      (notif.user_id === user.id ||
        (user.organizationId && notif.organization_id === user.organizationId) ||
        (notif.user_id === null && notif.target_role === user.role))
    ) {
      await db.notifications.updateOne({ id: notif.id }, { $set: { is_read: 1 } });
    }
    res.json({ ok: true });
  })
);

router.post(
  '/notifications/read-all',
  requireAuth,
  wrap(async (req, res) => {
    const db = getDb();
    const user = req.user!;
    const orClauses: Record<string, unknown>[] = [{ user_id: user.id }];
    if (user.organizationId) {
      orClauses.push({
        organization_id: user.organizationId,
        $or: [{ target_role: null }, { target_role: user.role }],
      });
    }
    orClauses.push({ user_id: null, organization_id: null, target_role: user.role });
    await db.notifications.updateMany({ $or: orClauses }, { $set: { is_read: 1 } });
    res.json({ ok: true });
  })
);

export default router;
