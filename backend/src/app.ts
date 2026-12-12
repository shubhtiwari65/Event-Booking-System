import cors from 'cors';
import express from 'express';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';

/**
 * Builds the Express application without starting a server,
 * so tests can drive it in-process with Supertest.
 */
export function createApp() {
  const app = express();
  app.use(cors({ origin: env.corsOrigin.split(',') }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
