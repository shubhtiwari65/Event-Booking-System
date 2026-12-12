import { withTransaction, type TransactionRunner } from '../../db/pool';
import { badRequest, conflict, forbidden, notFound } from '../../errors/AppError';
import { systemClock, type Clock } from '../../lib/clock';
import type { EventRepository } from '../events/event.repository';
import type { Booking, BookingRepository, BookingWithEvent } from './booking.repository';

export interface MyBooking extends BookingWithEvent {
  /** True when the booking is confirmed and its event has not started yet. */
  canCancel: boolean;
}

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

  /** The user's bookings, each flagged with whether it can still be cancelled. */
  async listForUser(userId: string): Promise<MyBooking[]> {
    const now = this.clock.now().getTime();
    const bookings = await this.bookings.findByUser(userId);
    return bookings.map((b) => ({
      ...b,
      canCancel: b.status === 'CONFIRMED' && b.event.startsAt.getTime() > now,
    }));
  }

  /**
   * Cancels a booking made by `userId` before its event starts and returns the
   * tickets to the event. Booking and event rows are locked, so two simultaneous
   * cancellations cannot both succeed.
   */
  cancel(userId: string, bookingId: string): Promise<Booking> {
    return this.runInTransaction(async (tx) => {
      const booking = await this.bookings.findByIdForUpdate(bookingId, tx);
      if (!booking) throw notFound('Booking not found');
      if (booking.userId !== userId) throw forbidden('You can only cancel your own bookings');
      if (booking.status === 'CANCELLED') throw conflict('ALREADY_CANCELLED', 'This booking is already cancelled');

      const event = await this.events.findByIdForUpdate(booking.eventId, tx);
      if (!event) throw notFound('Event not found');
      if (event.startsAt.getTime() <= this.clock.now().getTime()) {
        throw badRequest('EVENT_STARTED', 'This event has already started, so the booking can no longer be cancelled');
      }

      await this.events.changeSeats(event.id, booking.tickets, tx);
      return this.bookings.markCancelled(booking.id, tx);
    });
  }
}
