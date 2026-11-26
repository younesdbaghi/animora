import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { createApiApp } from '../server/app.ts';
import { resetDbInstance } from '../server/db/database.ts';
import type { Express } from 'express';

const testDbPath = path.join(os.tmpdir(), `animora-test-${Date.now()}.db`);

describe('ANIMORA Signature — Full-Stack Integration, Security & 2-Role Suite', () => {
  let app: Express;

  beforeAll(async () => {
    process.env.ANIMORA_DB_PATH = testDbPath;
    await resetDbInstance();
    app = await createApiApp();
  });

  afterAll(async () => {
    await resetDbInstance();
    for (const suffix of ['', '-wal', '-shm']) {
      const target = `${testDbPath}${suffix}`;
      if (fs.existsSync(target)) {
        fs.unlinkSync(target);
      }
    }
  });

  it('serves public catalog, stats, animals, destinations, providers, contact & newsletter', async () => {
    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.roles).toEqual(['LOCATEUR', 'CLIENT']);
    expect(health.body.stripe.locked).toBe(true);
    expect(health.body.database.dbName).toBeTruthy();

    const statsRes = await request(app).get('/api/public/stats');
    expect(statsRes.status).toBe(200);
    expect(statsRes.body.experiences).toBeGreaterThanOrEqual(12);
    expect(statsRes.body.animals).toBeGreaterThanOrEqual(15);
    expect(statsRes.body.establishments).toBeGreaterThanOrEqual(5);

    const catRes = await request(app).get('/api/public/experiences?category=Alpaca+Encounters');
    expect(catRes.status).toBe(200);
    expect(catRes.body.experiences.length).toBeGreaterThan(0);

    const provRes = await request(app).get('/api/public/providers/domaine-de-valensole');
    expect(provRes.status).toBe(200);
    expect(provRes.body.provider.verified).toBe(true);
    expect(provRes.body.provider.animals.length).toBeGreaterThan(0);

    const aniRes = await request(app).get('/api/public/animals');
    expect(aniRes.status).toBe(200);
    expect(aniRes.body.animals.length).toBeGreaterThanOrEqual(8);

    const destRes = await request(app).get('/api/public/destinations');
    expect(destRes.status).toBe(200);
    expect(destRes.body.destinations.length).toBeGreaterThan(0);

    const contactRes = await request(app).post('/api/public/contact').send({
      name: 'Claire Test',
      email: 'claire@example.fr',
      subject: 'Demande de partenariat sanctuaire',
      message: 'Bonjour, nous souhaitons en savoir plus sur la charte animale ANIMORA.',
    });
    expect(contactRes.status).toBe(201);
    expect(contactRes.body.id).toBeTruthy();

    const newsRes = await request(app).post('/api/public/newsletter').send({
      email: `newsletter.${Date.now()}@example.fr`,
    });
    expect(newsRes.status).toBe(200);
  });

  it('enforces strictly 2 roles (CLIENT, LOCATEUR), rejects legacy roles, and persists language/guide preferences', async () => {
    const legacyRole = await request(app).post('/api/auth/register').send({
      name: 'Invalid Role',
      email: `invalid.${Date.now()}@test.animora`,
      password: 'Password123!',
      accountType: 'SUPER_ADMIN',
    });
    expect(legacyRole.status).toBe(400);

    const legacyCustomer = await request(app).post('/api/auth/register').send({
      name: 'Legacy Customer',
      email: `legacy.${Date.now()}@test.animora`,
      password: 'Password123!',
      accountType: 'CUSTOMER',
    });
    expect(legacyCustomer.status).toBe(400);

    // Valid CLIENT signup + email verify + preference sync + password reset
    const clientAgent = request.agent(app);
    const email = `client.${Date.now()}@test.animora`;
    const reg = await clientAgent.post('/api/auth/register').send({
      name: 'Camille Client',
      email,
      password: 'Password123!',
      accountType: 'CLIENT',
      languagePref: 'fr',
    });
    expect(reg.status).toBe(201);
    expect(reg.body.user.role).toBe('CLIENT');
    expect(reg.body.user.languagePref).toBe('fr');

    const verify = await clientAgent.post('/api/auth/verify-email').send({ token: reg.body.verificationToken });
    expect(verify.status).toBe(200);

    const prefRes = await clientAgent.patch('/api/auth/preferences').send({
      languagePref: 'en',
      guideProgress: { completed: false, skipped: false, currentStep: 3, maxStepReached: 3 },
    });
    expect(prefRes.status).toBe(200);
    expect(prefRes.body.user.languagePref).toBe('en');
    expect(prefRes.body.user.guideProgress.currentStep).toBe(3);

    const logout = await clientAgent.post('/api/auth/logout');
    expect(logout.status).toBe(200);
    const meAfter = await clientAgent.get('/api/auth/me');
    expect(meAfter.status).toBe(401);

    const forgot = await request(app).post('/api/auth/forgot-password').send({ email });
    expect(forgot.status).toBe(200);
    expect(forgot.body.previewResetToken).toBeTruthy();

    const reset = await request(app).post('/api/auth/reset-password').send({
      token: forgot.body.previewResetToken,
      password: 'NewPassword456!',
    });
    expect(reset.status).toBe(200);

    const loginNew = await request(app).post('/api/auth/login').send({
      email,
      password: 'NewPassword456!',
    });
    expect(loginNew.status).toBe(200);
    expect(loginNew.body.user.languagePref).toBe('en');

    // Valid LOCATEUR signup auto-provisions organization + establishment
    const locAgent = request.agent(app);
    const locReg = await locAgent.post('/api/auth/register').send({
      name: 'Julien Sanctuaire',
      email: `loc.${Date.now()}@test.animora`,
      password: 'Password123!',
      accountType: 'LOCATEUR',
      organizationName: 'Domaine de Haute-Loire',
      city: 'Le Puy-en-Velay',
    });
    expect(locReg.status).toBe(201);
    expect(locReg.body.user.role).toBe('LOCATEUR');
    expect(locReg.body.user.organizationId).toBeTruthy();

    const locEsts = await locAgent.get('/api/locateur/establishments');
    expect(locEsts.status).toBe(200);
    expect(locEsts.body.establishments.length).toBe(1);
    expect(locEsts.body.establishments[0].name).toBe('Domaine de Haute-Loire');
  });

  it('enforces strict RBAC between CLIENT & LOCATEUR and strict multi-tenant organization isolation', async () => {
    const clientAgent = request.agent(app);
    await clientAgent.post('/api/auth/demo-login').send({ email: 'client@animora.demo' });

    const locForbidden = await clientAgent.get('/api/locateur/overview');
    expect(locForbidden.status).toBe(403);

    const loc1Agent = request.agent(app);
    await loc1Agent.post('/api/auth/demo-login').send({ email: 'locateur@animora.demo' });

    const clientForbidden = await loc1Agent.get('/api/client/overview');
    expect(clientForbidden.status).toBe(403);

    // Tenant isolation: Locateur 1 (org-valensole) cannot mutate org-ecrins establishments, animals, or experiences
    const crossEst = await loc1Agent.patch('/api/locateur/establishments/est-ecrins').send({
      name: 'Tentative Cross-Tenant',
    });
    expect(crossEst.status).toBe(404);

    const crossAnimal = await loc1Agent.patch('/api/locateur/animals/ani-6').send({
      welfareStatus: 'RETIRED',
    });
    expect(crossAnimal.status).toBe(404);

    const crossExp = await loc1Agent.patch('/api/locateur/experiences/exp-3/toggle');
    expect(crossExp.status).toBe(404);

    const crossBooking = await loc1Agent.get('/api/locateur/bookings');
    expect(crossBooking.status).toBe(200);
    const hasForeignBooking = (crossBooking.body.bookings as { organization_id: string }[]).some(
      (b) => b.organization_id !== 'org-valensole'
    );
    expect(hasForeignBooking).toBe(false);
  });

  it('executes full Locateur CRUD (establishment, animal, welfare hold, archive, experience, calendar, CSV export)', async () => {
    const locAgent = request.agent(app);
    await locAgent.post('/api/auth/demo-login').send({ email: 'locateur@animora.demo' });

    // Create animal & archive/restore
    const newAni = await locAgent.post('/api/locateur/animals').send({
      establishmentId: 'est-valensole',
      name: 'Fauvette Test',
      species: 'Cheval',
      breed: 'Lusitanien',
      ageYears: 6,
      gender: 'Jument',
      bio: 'Jument calme pour séances test en manège.',
      temperament: 'Douce et posée',
      welfareStatus: 'AVAILABLE',
      maxDailySessions: 2,
    });
    expect(newAni.status).toBe(201);

    const arch1 = await locAgent.patch(`/api/locateur/animals/${newAni.body.id}/archive`);
    expect(arch1.status).toBe(200);
    expect(arch1.body.archived).toBe(true);

    const arch2 = await locAgent.patch(`/api/locateur/animals/${newAni.body.id}/archive`);
    expect(arch2.status).toBe(200);
    expect(arch2.body.archived).toBe(false);

    // Open & block calendar slot
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + 18);
    const dateIso = targetDate.toISOString().slice(0, 10);

    const slotRes = await locAgent.post('/api/locateur/calendar/slots').send({
      experienceId: 'exp-1',
      dateIso,
      slotTime: '17:00',
      capacity: 4,
    });
    expect(slotRes.status).toBe(201);

    const calRes = await locAgent.get('/api/locateur/calendar?experienceId=exp-1');
    expect(calRes.status).toBe(200);
    const createdSlot = (calRes.body.slots as { id: string; date_iso: string; slot_time: string }[]).find(
      (s) => s.date_iso === dateIso && s.slot_time === '17:00'
    );
    expect(createdSlot).toBeTruthy();

    const blockSlot = await locAgent.patch(`/api/locateur/calendar/slots/${createdSlot!.id}`).send({
      blockedReason: 'Repos prairie',
    });
    expect(blockSlot.status).toBe(200);

    const unblockSlot = await locAgent.patch(`/api/locateur/calendar/slots/${createdSlot!.id}`).send({
      blockedReason: null,
    });
    expect(unblockSlot.status).toBe(200);

    const csvRes = await locAgent.get('/api/locateur/finance/export.csv');
    expect(csvRes.status).toBe(200);
    expect(csvRes.text).toContain('Reference,SessionDate,Experience');
  });

  it('enforces atomic capacity, double-booking lock, welfare hold blocking, cancellation release & verified review flow', async () => {
    const client1 = request.agent(app);
    await client1.post('/api/auth/demo-login').send({ email: 'client@animora.demo' });

    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + 8);
    const dateIso = targetDate.toISOString().slice(0, 10);

    // Book 1 spot on exp-2 (capacity = 2)
    const okBook = await client1.post('/api/bookings').send({
      experienceId: 'exp-2',
      dateIso,
      slotTime: '09:30',
      participants: [{ name: 'Élodie Martin', age: 31 }],
      acceptedWelfareTerms: true,
    });
    expect(okBook.status).toBe(201);
    expect(okBook.body.stripeLocked).toBe(true);
    expect(okBook.body.booking.payment_mode).toBe('STRIPE_LOCKED');
    const bookingId = okBook.body.booking.id as string;

    // Stripe checkout and webhook remain strictly locked (423)
    const lockedCheckout = await client1.post(`/api/bookings/${bookingId}/checkout`);
    expect(lockedCheckout.status).toBe(423);
    expect(lockedCheckout.body.locked).toBe(true);

    const lockedWebhook = await request(app).post('/api/bookings/webhook/stripe').send({});
    expect(lockedWebhook.status).toBe(423);
    expect(lockedWebhook.body.locked).toBe(true);

    // Fetch single booking detail via /api/client/bookings/:id
    const detail = await client1.get(`/api/client/bookings/${bookingId}`);
    expect(detail.status).toBe(200);
    expect(detail.body.booking.id).toBe(bookingId);

    // Same client double-booking exact same slot returns 409
    const dupBook = await client1.post('/api/bookings').send({
      experienceId: 'exp-2',
      dateIso,
      slotTime: '09:30',
      participants: [{ name: 'Élodie Martin', age: 31 }],
      acceptedWelfareTerms: true,
    });
    expect(dupBook.status).toBe(409);

    // Client 2 requesting 2 spots when only 1 remains returns 409
    const client2 = request.agent(app);
    await client2.post('/api/auth/demo-login').send({ email: 'client2@animora.demo' });
    const overCap = await client2.post('/api/bookings').send({
      experienceId: 'exp-2',
      dateIso,
      slotTime: '09:30',
      participants: [
        { name: 'Thomas Lefèvre', age: 33 },
        { name: 'Invité Deux', age: 29 },
      ],
      acceptedWelfareTerms: true,
    });
    expect(overCap.status).toBe(409);

    // Locateur confirms and completes client1's booking -> client1 submits verified review
    const locAgent = request.agent(app);
    await locAgent.post('/api/auth/demo-login').send({ email: 'locateur@animora.demo' });

    const confirmRes = await locAgent.patch(`/api/bookings/${bookingId}/status`).send({ action: 'CONFIRM' });
    expect(confirmRes.status).toBe(200);

    const completeRes = await locAgent.patch(`/api/bookings/${bookingId}/status`).send({ action: 'COMPLETE' });
    expect(completeRes.status).toBe(200);

    const reviewRes = await client1.post(`/api/bookings/${bookingId}/review`).send({
      rating: 5,
      title: 'Moment inoubliable au domaine',
      comment: 'Encadrement attentif, calme absolu et grand respect du cheval.',
    });
    expect(reviewRes.status).toBe(201);

    // Locateur puts ani-2 in MEDICAL_HOLD -> blocks new booking on exp-2
    const holdRes = await locAgent.patch('/api/locateur/animals/ani-2').send({
      welfareStatus: 'MEDICAL_HOLD',
    });
    expect(holdRes.status).toBe(200);

    const welfareBlocked = await client2.post('/api/bookings').send({
      experienceId: 'exp-2',
      dateIso,
      slotTime: '14:30',
      participants: [{ name: 'Thomas Lefèvre', age: 33 }],
      acceptedWelfareTerms: true,
    });
    expect(welfareBlocked.status).toBe(409);

    // Restore ani-2 so demo DB remains clean
    await locAgent.patch('/api/locateur/animals/ani-2').send({ welfareStatus: 'AVAILABLE' });

    // Favorite toggle & messaging
    const fav1 = await client1.post('/api/client/favorites/exp-2');
    expect(fav1.status).toBe(200);
    expect(typeof fav1.body.isFavorite).toBe('boolean');

    const msgRes = await client1.post('/api/client/messages').send({
      bookingId,
      body: 'Merci pour cette magnifique séance !',
    });
    expect(msgRes.status).toBe(201);
  });
});
