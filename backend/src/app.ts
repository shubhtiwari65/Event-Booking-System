import cors from 'cors';
import express from 'express';
import { env } from './config/env';
import { bcryptHasher } from './lib/password';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { createAuthRouter } from './modules/auth/auth.routes';
import { AuthService } from './modules/auth/auth.service';
import { UserRepository } from './modules/auth/user.repository';
import { BookingRepository } from './modules/bookings/booking.repository';
import { createBookingRouter } from './modules/bookings/booking.routes';
import { BookingService } from './modules/bookings/booking.service';
import { EventRepository } from './modules/events/event.repository';
import { createEventRouter } from './modules/events/event.routes';
import { EventService } from './modules/events/event.service';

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

  // Composition root: wire repositories -> services -> routers.
  const authService = new AuthService(new UserRepository(), bcryptHasher);
  const eventRepository = new EventRepository();
  const eventService = new EventService(eventRepository);
  app.use('/api/auth', createAuthRouter(authService));
  const bookingService = new BookingService(eventRepository, new BookingRepository());
  app.use('/api/events', createEventRouter(eventService));
  app.use('/api', createBookingRouter(bookingService));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
