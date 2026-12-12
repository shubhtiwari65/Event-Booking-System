import { withTransaction, type TransactionRunner } from '../../db/pool';
import { badRequest, notFound } from '../../errors/AppError';
import { systemClock, type Clock } from '../../lib/clock';
import type { EventRepository } from '../events/event.repository';
import type { Booking, BookingRepository } from './booking.repository';

/** Multiplies in whole paise/cents so totals never pick up floating point noise. */
const totalFor = (unitPrice: number, tickets: number) => Math.round(unitPrice * 100 * tickets) / 100;

/** Ticket booking use cases. */
export class BookingService {
  constructor(
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository,
    private readonly runInTransaction: TransactionRunner = withTransaction,
    private readonly clock: Clock = systemClock,
  ) {}

  /**
   * Books `tickets` seats for a user. The event row is locked for the whole
   * transaction, so concurrent bookings are serialised and can never oversell.
   */
  book(userId: string, eventId: string, tickets: number): Promise<Booking> {
    return this.runInTransaction(async (tx) => {
      const event = await this.events.findByIdForUpdate(eventId, tx);
      if (!event) throw notFound('Event not found');

      if (event.startsAt.getTime() <= this.clock.now().getTime()) {
        throw badRequest('EVENT_STARTED', 'This event has already started and can no longer be booked');
      }
      if (tickets > event.seatsAvailable) {
        throw badRequest(
          'INSUFFICIENT_SEATS',
          event.seatsAvailable === 0
            ? 'This event is sold out'
            : `Only ${event.seatsAvailable} seat(s) available, but ${tickets} requested`,
        );
      }

      await this.events.changeSeats(eventId, -tickets, tx);
      return this.bookings.create(
        { userId, eventId, tickets, unitPrice: event.price, totalPrice: totalFor(event.price, tickets) },
        tx,
      );
    });
  }
}
