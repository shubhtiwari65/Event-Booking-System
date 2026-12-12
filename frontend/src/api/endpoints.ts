import { apiRequest } from './client';
import type { AuthResponse, Booking, EventFilters, EventInput, EventItem, MyBooking } from './types';

/** Builds a query string, dropping empty filters and converting dates to ISO. */
export function toSearchParams(filters: EventFilters): string {
  const params = new URLSearchParams();
  for (const [key, raw] of Object.entries(filters)) {
    const value = typeof raw === 'string' ? raw.trim() : raw;
    if (value === undefined || value === '') continue;
    if (key === 'from') params.set(key, new Date(`${value}T00:00:00`).toISOString());
    else if (key === 'to') params.set(key, new Date(`${value}T23:59:59.999`).toISOString());
    else params.set(key, String(value));
  }
  return params.toString();
}

const hasFilters = (filters: EventFilters) => toSearchParams(filters) !== '';

/** Typed functions for every API endpoint the SPA uses. */
export const api = {
  register: (body: { name: string; email: string; password: string }) =>
    apiRequest<AuthResponse>('/auth/register', { method: 'POST', body }),
  login: (body: { email: string; password: string }) => apiRequest<AuthResponse>('/auth/login', { method: 'POST', body }),

  /** Upcoming events, or a filtered search when any filter is set. */
  listEvents: (filters: EventFilters = {}) =>
    hasFilters(filters)
      ? apiRequest<EventItem[]>(`/events/search?${toSearchParams(filters)}`)
      : apiRequest<EventItem[]>('/events'),
  createEvent: (body: EventInput) => apiRequest<EventItem>('/events', { method: 'POST', body }),
  updateEvent: (id: string, body: Partial<EventInput>) => apiRequest<EventItem>(`/events/${id}`, { method: 'PUT', body }),
  deleteEvent: (id: string) => apiRequest<void>(`/events/${id}`, { method: 'DELETE' }),
  addSeats: (id: string, seats: number) =>
    apiRequest<EventItem>(`/events/${id}/add-seats`, { method: 'POST', body: { seats } }),

  bookTickets: (eventId: string, tickets: number) =>
    apiRequest<Booking>(`/events/${eventId}/book`, { method: 'POST', body: { tickets } }),
  myBookings: () => apiRequest<MyBooking[]>('/bookings/me'),
  cancelBooking: (id: string) => apiRequest<Booking>(`/bookings/${id}/cancel`, { method: 'POST' }),
};
