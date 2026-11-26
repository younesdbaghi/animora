import express, { type NextFunction, type Request, type Response } from 'express';
import cookieParser from 'cookie-parser';
import { attachOptionalAuth } from './middleware/auth.ts';
import authRoutes from './routes/auth.ts';
import publicRoutes from './routes/public.ts';
import bookingRoutes, { STRIPE_LOCKED } from './routes/bookings.ts';
import clientRoutes from './routes/client.ts';
import locateurRoutes from './routes/locateur.ts';
import { getDb, initDb } from './db/database.ts';
import { seedDatabase } from './db/seed.ts';

export async function createApiApp(): Promise<express.Express> {
  const db = await initDb();

  // Normalize cleanly to strict 2-role model (LOCATEUR & CLIENT)
  const legacyCount = await db.users.countDocuments({ role: { $nin: ['LOCATEUR', 'CLIENT'] } });
  if (legacyCount > 0) {
    await seedDatabase(true);
  } else {
    await seedDatabase(false);
  }

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));
  app.use(cookieParser());
  app.use(attachOptionalAuth);

  app.get('/api/health', (_req, res) => {
    const activeDb = getDb();
    res.json({
      ok: true,
      service: 'ANIMORA API',
      roles: ['LOCATEUR', 'CLIENT'],
      database: {
        engine: activeDb.engine,
        dbName: activeDb.dbName,
        uriConfigured: Boolean((process.env.MONGODB_URI || '').trim()),
      },
      stripe: {
        locked: STRIPE_LOCKED,
        mode: 'STRIPE_LOCKED',
      },
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/public', publicRoutes);
  app.use('/api/bookings', bookingRoutes);
  app.use('/api/client', clientRoutes);
  app.use('/api/locateur', locateurRoutes);

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found' });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[ANIMORA API Error]', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Erreur interne du serveur' });
    }
  });

  return app;
}
