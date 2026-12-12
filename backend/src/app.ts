import cors from 'cors';
import express from 'express';
import { env } from './config/env';
import { buildServices, type Services } from './container';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { createAuthRouter } from './modules/auth/auth.routes';
import { createBookingRouter } from './modules/bookings/booking.routes';
import { createEventRouter } from './modules/events/event.routes';

/**
 * Builds the Express application without starting a server,
 * so tests can drive it in-process with Supertest.
 */
export function createApp(services: Services = buildServices()) {
  const app = express();
  app.use(cors({ origin: env.corsOrigin.split(',') }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRouter(services.auth));
  app.use('/api/events', createEventRouter(services.events));
  app.use('/api', createBookingRouter(services.bookings));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
