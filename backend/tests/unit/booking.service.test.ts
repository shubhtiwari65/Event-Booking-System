import { describe, expect, it, vi } from 'vitest';
import type { Queryable } from '../../src/db/pool';
import { AppError } from '../../src/errors/AppError';
import { fixedClock } from '../../src/lib/clock';
import type { BookingRepository } from '../../src/modules/bookings/booking.repository';
import { BookingService } from '../../src/modules/bookings/booking.service';
import type { Event, EventRepository } from '../../src/modules/events/event.repository';

const NOW = new Date('2027-03-01T10:00:00Z');

const event = (overrides: Partial<Event> = {}): Event => ({
  id: 'event-1',
  code: 'E1',
  name: 'Event',
  venue: 'Hall',
  category: 'CONCERT',
  startsAt: new Date('2027-03-10T18:00:00Z'),
  price: 120.5,
  seatsAvailable: 10,
  createdAt: NOW,
  updatedAt: NOW,
  ...overrides,
});

/** Builds a BookingService wired to in-memory doubles and a fixed clock. */
function setup(current: Event | null) {
  const tx = {} as Queryable;
  const events = {
    findByIdForUpdate: vi.fn().mockResolvedValue(current),
    changeSeats: vi.fn().mockResolvedValue(current),
  } as unknown as EventRepository;
  const bookings = {
    create: vi.fn().mockImplementation(async (b) => ({ id: 'b1', status: 'CONFIRMED', bookedAt: NOW, ...b })),
  } as unknown as BookingRepository;
  const runInTransaction = vi.fn(async (work: (q: Queryable) => Promise<unknown>) => work(tx)) as any;
  const service = new BookingService(events, bookings, runInTransaction, fixedClock(NOW));
  return { service, events, bookings };
}

const codeOf = async (promise: Promise<unknown>) => {
  try {
    await promise;
  } catch (error) {
    return (error as AppError).code;
  }
  return 'NO_ERROR';
};

describe('BookingService.book (unit)', () => {
  it('charges ticket price x tickets and reserves the seats', async () => {
    const { service, events, bookings } = setup(event({ price: 120.5 }));
    const booking = await service.book('user-1', 'event-1', 3);

    expect(booking.totalPrice).toBe(361.5);
    expect(bookings.create).toHaveBeenCalledWith(
      { userId: 'user-1', eventId: 'event-1', tickets: 3, unitPrice: 120.5, totalPrice: 361.5 },
      expect.anything(),
    );
    expect(events.changeSeats).toHaveBeenCalledWith('event-1', -3, expect.anything());
  });

  it('rounds the total to whole paise to avoid floating point drift', async () => {
    const { service } = setup(event({ price: 0.1 }));
    expect((await service.book('u', 'event-1', 3)).totalPrice).toBe(0.3);
  });

  it('refuses an event starting exactly now', async () => {
    const { service, bookings } = setup(event({ startsAt: NOW }));
    expect(await codeOf(service.book('u', 'event-1', 1))).toBe('EVENT_STARTED');
    expect(bookings.create).not.toHaveBeenCalled();
  });

  it('refuses when tickets exceed seats and changes nothing', async () => {
    const { service, events, bookings } = setup(event({ seatsAvailable: 2 }));
    expect(await codeOf(service.book('u', 'event-1', 3))).toBe('INSUFFICIENT_SEATS');
    expect(events.changeSeats).not.toHaveBeenCalled();
    expect(bookings.create).not.toHaveBeenCalled();
  });

  it('reports a missing event as NOT_FOUND', async () => {
    const { service } = setup(null);
    expect(await codeOf(service.book('u', 'missing', 1))).toBe('NOT_FOUND');
  });
});
