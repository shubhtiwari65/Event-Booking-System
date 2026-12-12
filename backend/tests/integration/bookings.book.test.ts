import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { pool, resetDb } from '../helpers/db';
import { createEvent, createUser, daysFromNow } from '../helpers/factories';

const app = createApp();
let admin: Awaited<ReturnType<typeof createUser>>;
let user: Awaited<ReturnType<typeof createUser>>;

beforeEach(async () => {
  await resetDb();
  admin = await createUser('ADMIN');
  user = await createUser('USER');
});
afterAll(() => pool.end());

const seatsOf = async (eventId: string) =>
  (await pool.query('SELECT seats_available FROM events WHERE id = $1', [eventId])).rows[0].seats_available as number;

const book = (eventId: string, body: unknown, auth = user.auth) =>
  request(app).post(`/api/events/${eventId}/book`).set('Authorization', auth).send(body as object);

describe('POST /api/events/:id/book', () => {
  it('books tickets, stores the booking and decreases seats by the ticket count', async () => {
    const eventId = await createEvent({ price: 750, seatsAvailable: 10 });

    const res = await book(eventId, { tickets: 3 });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      id: expect.any(String),
      userId: user.id,
      eventId,
      tickets: 3,
      unitPrice: 750,
      totalPrice: 2250,
      status: 'CONFIRMED',
    });
    expect(new Date(res.body.bookedAt).getTime()).toBeLessThanOrEqual(Date.now());
    expect(await seatsOf(eventId)).toBe(7);

    const { rows } = await pool.query('SELECT * FROM bookings WHERE id = $1', [res.body.id]);
    expect(rows[0]).toMatchObject({ user_id: user.id, event_id: eventId, tickets: 3, total_price: 2250, status: 'CONFIRMED' });
  });

  it('keeps the price paid even if the event price changes later', async () => {
    const eventId = await createEvent({ price: 100, seatsAvailable: 10 });
    const res = await book(eventId, { tickets: 2 });
    await request(app).put(`/api/events/${eventId}`).set('Authorization', admin.auth).send({ price: 999 });

    const { rows } = await pool.query('SELECT unit_price, total_price FROM bookings WHERE id = $1', [res.body.id]);
    expect(rows[0]).toEqual({ unit_price: 100, total_price: 200 });
  });

  it('allows booking every remaining seat, after which the event is sold out', async () => {
    const eventId = await createEvent({ seatsAvailable: 4 });
    expect((await book(eventId, { tickets: 4 })).status).toBe(201);
    expect(await seatsOf(eventId)).toBe(0);

    const res = await book(eventId, { tickets: 1 });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INSUFFICIENT_SEATS');
  });

  it('rejects more tickets than seats available and leaves seats unchanged', async () => {
    const eventId = await createEvent({ seatsAvailable: 5 });
    const res = await book(eventId, { tickets: 6 });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INSUFFICIENT_SEATS');
    expect(res.body.error.message).toMatch(/5/);
    expect(await seatsOf(eventId)).toBe(5);
  });

  it.each([
    ['zero', { tickets: 0 }],
    ['negative', { tickets: -2 }],
    ['fractional', { tickets: 2.5 }],
    ['a numeric string', { tickets: '2' }],
    ['null', { tickets: null }],
    ['missing', {}],
  ])('rejects a %s ticket count with 400 and leaves seats unchanged', async (_label, body) => {
    const eventId = await createEvent({ seatsAvailable: 10 });
    const res = await book(eventId, body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.message).toMatch(/tickets/);
    expect(await seatsOf(eventId)).toBe(10);
    const { rows } = await pool.query('SELECT count(*)::int AS n FROM bookings');
    expect(rows[0].n).toBe(0);
  });

  it('rejects booking an event that has already started', async () => {
    const eventId = await createEvent({ startsAt: daysFromNow(-1), seatsAvailable: 10 });
    const res = await book(eventId, { tickets: 1 });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('EVENT_STARTED');
    expect(await seatsOf(eventId)).toBe(10);
  });

  it('returns 404 for an unknown event', async () => {
    const res = await book('00000000-0000-0000-0000-000000000000', { tickets: 1 });
    expect(res.status).toBe(404);
  });

  it('returns 400 for a malformed event id', async () => {
    const res = await book('nope', { tickets: 1 });
    expect(res.status).toBe(400);
  });

  it('requires authentication', async () => {
    const eventId = await createEvent();
    const res = await request(app).post(`/api/events/${eventId}/book`).send({ tickets: 1 });
    expect(res.status).toBe(401);
  });

  it('never oversells under concurrent requests', async () => {
    const eventId = await createEvent({ seatsAvailable: 10 });

    const results = await Promise.all(Array.from({ length: 15 }, () => book(eventId, { tickets: 1 })));

    expect(results.filter((r) => r.status === 201)).toHaveLength(10);
    expect(results.filter((r) => r.status === 400)).toHaveLength(5);
    expect(await seatsOf(eventId)).toBe(0);
    const { rows } = await pool.query('SELECT COALESCE(SUM(tickets), 0)::int AS sold FROM bookings WHERE event_id = $1', [eventId]);
    expect(rows[0].sold).toBe(10);
  });
});

describe('POST /api/events/:id/add-seats', () => {
  const addSeats = (eventId: string, body: unknown, auth = admin.auth) =>
    request(app).post(`/api/events/${eventId}/add-seats`).set('Authorization', auth).send(body as object);

  it('lets an admin add seats to an event', async () => {
    const eventId = await createEvent({ seatsAvailable: 10 });
    const res = await addSeats(eventId, { seats: 50 });

    expect(res.status).toBe(200);
    expect(res.body.seatsAvailable).toBe(60);
    expect(await seatsOf(eventId)).toBe(60);
  });

  it('re-opens a sold-out event for booking', async () => {
    const eventId = await createEvent({ seatsAvailable: 0 });
    await addSeats(eventId, { seats: 2 });
    expect((await book(eventId, { tickets: 2 })).status).toBe(201);
  });

  it('forbids non-admins', async () => {
    const eventId = await createEvent({ seatsAvailable: 10 });
    const res = await addSeats(eventId, { seats: 5 }, user.auth);
    expect(res.status).toBe(403);
    expect(await seatsOf(eventId)).toBe(10);
  });

  it.each([[{ seats: 0 }], [{ seats: -5 }], [{ seats: 1.5 }], [{ seats: '10' }], [{}]])(
    'rejects invalid body %j with 400',
    async (body) => {
      const eventId = await createEvent({ seatsAvailable: 10 });
      const res = await addSeats(eventId, body);
      expect(res.status).toBe(400);
      expect(await seatsOf(eventId)).toBe(10);
    },
  );

  it('returns 404 for an unknown event', async () => {
    const res = await addSeats('00000000-0000-0000-0000-000000000000', { seats: 5 });
    expect(res.status).toBe(404);
  });
});
