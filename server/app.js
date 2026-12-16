import express from 'express';
import cors from 'cors';
import { dbQuery, isDatabaseConfigured } from './db.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createCatalogRouter } from './routes/catalogRoutes.js';
import { createOperationsRouter } from './routes/operationsRoutes.js';

export function createApiApp(deps = {}) {
  const query = deps.query || dbQuery;
  const hasDb = deps.isConfigured || isDatabaseConfigured;

  const app = express();
  app.use(
    cors({
      origin: process.env.CORS_ORIGIN || true,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '4mb' }));

  const requireDb = (_req, res, next) => {
    if (!hasDb()) {
      res.status(503).json({
        ok: false,
        error:
          'PostgreSQL no está configurado (DATABASE_URL faltante). Configura .env para usar persistencia en BD.',
      });
      return;
    }
    next();
  };

  app.get('/api/health', async (_req, res) => {
    if (!hasDb()) {
      res.json({
        ok: true,
        data: {
          status: 'ok',
          database: 'not_configured',
          timestamp: new Date().toISOString(),
        },
      });
      return;
    }
    try {
      await query('SELECT 1 AS alive');
      res.json({
        ok: true,
        data: {
          status: 'ok',
          database: 'connected',
          timestamp: new Date().toISOString(),
        },
      });
    } catch {
      res.status(503).json({
        ok: false,
        error: 'No se pudo conectar con PostgreSQL.',
      });
    }
  });

  const routeDeps = { query, requireDb };
  app.use('/api', createAuthRouter(routeDeps));
  app.use('/api', createCatalogRouter(routeDeps));
  app.use('/api', createOperationsRouter(routeDeps));

  app.use((err, _req, res, _next) => {
    console.error('[Brasa API Error]', err?.message || err);
    res.status(500).json({
      ok: false,
      error: 'Error interno al procesar la solicitud en la base de datos.',
    });
  });

  return app;
}
