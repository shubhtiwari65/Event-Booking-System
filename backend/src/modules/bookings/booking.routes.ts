import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { idParamSchema } from '../events/event.schema';
import { bookTicketsSchema } from './booking.schema';
import type { BookingService } from './booking.service';

/** Booking routes, mounted under /api. All require login. */
export function createBookingRouter(bookings: BookingService) {
  const router = Router();

  router.post(
    '/events/:id/book',
    authenticate,
    validate(idParamSchema, 'params'),
    validate(bookTicketsSchema),
    async (req, res) => {
      const booking = await bookings.book(req.user!.id, res.locals.params.id, res.locals.body.tickets);
      res.status(201).json(booking);
    },
  );

  return router;
}
