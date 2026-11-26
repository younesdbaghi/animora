import 'dotenv/config';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { createApiApp } from './server/app.ts';
import { initRealtimeServer } from './server/services/realtime.ts';

async function startServer() {
  const app = await createApiApp();
  const httpServer = http.createServer(app);
  initRealtimeServer(httpServer);

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`ANIMORA full-stack server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ANIMORA server:', err);
  process.exit(1);
});
