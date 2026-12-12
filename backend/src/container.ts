import { bcryptHasher } from './lib/password';
import { systemClock, type Clock } from './lib/clock';
import { AuthService } from './modules/auth/auth.service';
import { UserRepository } from './modules/auth/user.repository';
import { BookingRepository } from './modules/bookings/booking.repository';
import { BookingService } from './modules/bookings/booking.service';
import { EventRepository } from './modules/events/event.repository';
import { EventService } from './modules/events/event.service';
import { withTransaction } from './db/pool';

export interface Services {
  auth: AuthService;
  events: EventService;
  bookings: BookingService;
}

/**
 * Composition root: the only place that knows which concrete
 * repositories and helpers each service gets (dependency inversion).
 */
export function buildServices(clock: Clock = systemClock): Services {
  const eventRepository = new EventRepository();
  return {
    auth: new AuthService(new UserRepository(), bcryptHasher),
    events: new EventService(eventRepository, clock),
    bookings: new BookingService(eventRepository, new BookingRepository(), withTransaction, clock),
  };
}
