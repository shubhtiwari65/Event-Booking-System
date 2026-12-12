import type { EventItem } from '../api/types';

export type Availability = { bookable: true } | { bookable: false; reason: 'Started' | 'Sold out' };

export const hasStarted = (startsAt: string, now = Date.now()) => new Date(startsAt).getTime() <= now;

/**
 * Whether an event can be booked right now. Mirrors the API rules so the UI can
 * disable the Book button up front; the server still has the final say.
 */
export function bookingAvailability(event: Pick<EventItem, 'startsAt' | 'seatsAvailable'>): Availability {
  if (hasStarted(event.startsAt)) return { bookable: false, reason: 'Started' };
  if (event.seatsAvailable <= 0) return { bookable: false, reason: 'Sold out' };
  return { bookable: true };
}
