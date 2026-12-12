import { toSearchParams } from '../api/endpoints';
import { bookingAvailability } from '../lib/eventStatus';
import { inDays, makeEvent } from './fixtures';

describe('bookingAvailability', () => {
  it('is bookable when the event is upcoming and has seats', () => {
    expect(bookingAvailability(makeEvent())).toEqual({ bookable: true });
  });

  it('is not bookable when sold out', () => {
    expect(bookingAvailability(makeEvent({ seatsAvailable: 0 }))).toEqual({ bookable: false, reason: 'Sold out' });
  });

  it('is not bookable once the event has started, even with seats left', () => {
    expect(bookingAvailability(makeEvent({ startsAt: inDays(-1) }))).toEqual({ bookable: false, reason: 'Started' });
  });

  it('reports "Started" before "Sold out" for past sold-out events', () => {
    expect(bookingAvailability(makeEvent({ startsAt: inDays(-1), seatsAvailable: 0 }))).toEqual({ bookable: false, reason: 'Started' });
  });
});

describe('toSearchParams', () => {
  it('drops empty filters and trims text', () => {
    expect(toSearchParams({ name: '  rock ', venue: '', category: '' })).toBe('name=rock');
  });

  it('turns a date range into whole-day ISO bounds', () => {
    const params = new URLSearchParams(toSearchParams({ from: '2027-03-01', to: '2027-03-02' }));
    expect(new Date(params.get('from')!).getDate()).toBe(1);
    expect(new Date(params.get('to')!).getHours()).toBe(23);
  });
});
