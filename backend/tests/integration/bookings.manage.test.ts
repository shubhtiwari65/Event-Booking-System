import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { pool, resetDb } from '../helpers/db';
import { createEvent, createUser, daysFromNow } from '../helpers/factories';

const app = createApp();
let alice: Awaited<ReturnType<typeof createUser>>;
let bob: Awaited<ReturnType<typeof createUser>>;

beforeEach(async () => {
  await resetDb();
  alice = await createUser('USER', { name: 'Alice' });
  bob = await createUser('USER', { name: 'Bob' });
});
afterAll(() => pool.end());

const seatsOf = async (eventId: string) =>
  (await pool.query('SELECT seats_available FROM events WHERE id = $1', [eventId])).rows[0].seats_available as number;

const book = async (eventId: string, tickets: number, auth = alice.auth) =>
  (await request(app).post(`/api/events/${eventId}/book`).set('Authorization', auth).send({ tickets })).body;

const cancel = (bookingId: string, auth = alice.auth) =>
  request(app).post(`/api/bookings/${bookingId}/cancel`).set('Authorization', auth);

/** Moves an event into the past, simulating time passing after a booking was made. */
const startEvent = (eventId: string) =>
  pool.query('UPDATE events SET starts_at = $2 WHERE id = $1', [eventId, daysFromNow(-1)]);

describe('GET /api/bookings/me', () => {
  it("lists only the logged-in user's bookings, newest first, with event details", async () => {
    const first = await createEvent({ name: 'First Show', code: 'FIRST' });
    const second = await createEvent({ name: 'Second Show', code: 'SECOND' });
    await book(first, 1);
    await book(second, 2);
    await book(first, 3, bob.auth);

    const res = await request(app).get('/api/bookings/me').set('Authorization', alice.auth);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body.map((b: any) => b.event.name)).toEqual(['Second Show', 'First Show']);
    expect(res.body[0]).toMatchObject({
      tickets: 2,
      status: 'CONFIRMED',
      canCancel: true,
      event: { id: second, code: 'SECOND', name: 'Second Show', venue: expect.any(String), startsAt: expect.any(String) },
    });
  });

  it('marks bookings for started events as not cancellable', async () => {
    const eventId = await createEvent();
    await book(eventId, 1);
    await startEvent(eventId);

    const res = await request(app).get('/api/bookings/me').set('Authorization', alice.auth);
    expect(res.body[0].canCancel).toBe(false);
  });

  it('returns an empty list for a user with no bookings', async () => {
    const res = await request(app).get('/api/bookings/me').set('Authorization', bob.auth);
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('requires authentication', async () => {
    const res = await request(app).get('/api/bookings/me');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/bookings/:id/cancel', () => {
  it('cancels the booking and returns its tickets to the event', async () => {
    const eventId = await createEvent({ seatsAvailable: 10 });
    const booking = await book(eventId, 4);
    expect(await seatsOf(eventId)).toBe(6);

    const res = await cancel(booking.id);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: booking.id, status: 'CANCELLED', cancelledAt: expect.any(String) });
    expect(await seatsOf(eventId)).toBe(10);
  });

  it('cannot cancel the same booking twice', async () => {
    const eventId = await createEvent({ seatsAvailable: 10 });
    const booking = await book(eventId, 4);
    await cancel(booking.id);

    const res = await cancel(booking.id);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('ALREADY_CANCELLED');
    expect(await seatsOf(eventId)).toBe(10);
  });

  it("forbids cancelling someone else's booking", async () => {
    const eventId = await createEvent({ seatsAvailable: 10 });
    const booking = await book(eventId, 2);

    const res = await cancel(booking.id, bob.auth);

    expect(res.status).toBe(403);
    expect(await seatsOf(eventId)).toBe(8);
  });

  it('forbids even an admin from cancelling another user\'s booking', async () => {
    const admin = await createUser('ADMIN');
    const eventId = await createEvent();
    const booking = await book(eventId, 1);
    const res = await cancel(booking.id, admin.auth);
    expect(res.status).toBe(403);
  });

  it('refuses to cancel once the event has started', async () => {
    const eventId = await createEvent({ seatsAvailable: 10 });
    const booking = await book(eventId, 2);
    await startEvent(eventId);

    const res = await cancel(booking.id);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('EVENT_STARTED');
    expect(await seatsOf(eventId)).toBe(8);
  });

  it('returns 404 for an unknown booking', async () => {
    const res = await cancel('00000000-0000-0000-0000-000000000000');
    expect(res.status).toBe(404);
  });

  it('returns 400 for a malformed booking id', async () => {
    const res = await cancel('not-a-uuid');
    expect(res.status).toBe(400);
  });

  it('requires authentication', async () => {
    const res = await request(app).post('/api/bookings/00000000-0000-0000-0000-000000000000/cancel');
    expect(res.status).toBe(401);
  });

  it('handles simultaneous cancel requests without returning seats twice', async () => {
    const eventId = await createEvent({ seatsAvailable: 10 });
    const booking = await book(eventId, 5);

    const results = await Promise.all([cancel(booking.id), cancel(booking.id), cancel(booking.id)]);

    expect(results.filter((r) => r.status === 200)).toHaveLength(1);
    expect(await seatsOf(eventId)).toBe(10);
  });
});
