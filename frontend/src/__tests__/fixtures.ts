import type { EventItem, MyBooking } from '../api/types';

const DAY = 86_400_000;
export const inDays = (days: number) => new Date(Date.now() + days * DAY).toISOString();

export const makeEvent = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 'evt-1',
  code: 'ROCK-27',
  name: 'Rock Night',
  venue: 'Phoenix Arena',
  category: 'CONCERT',
  startsAt: inDays(10),
  price: 1500,
  seatsAvailable: 25,
  ...overrides,
});

export const makeBooking = (overrides: Partial<MyBooking> = {}): MyBooking => ({
  id: 'bkg-1',
  userId: 'usr-1',
  eventId: 'evt-1',
  tickets: 2,
  unitPrice: 1500,
  totalPrice: 3000,
  status: 'CONFIRMED',
  bookedAt: new Date().toISOString(),
  cancelledAt: null,
  canCancel: true,
  event: { id: 'evt-1', code: 'ROCK-27', name: 'Rock Night', venue: 'Phoenix Arena', category: 'CONCERT', startsAt: inDays(10) },
  ...overrides,
});
