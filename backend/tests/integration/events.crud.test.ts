import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { pool, resetDb } from '../helpers/db';
import { createEvent, createUser, daysFromNow, eventPayload } from '../helpers/factories';

const app = createApp();
let admin: Awaited<ReturnType<typeof createUser>>;
let user: Awaited<ReturnType<typeof createUser>>;

beforeEach(async () => {
  await resetDb();
  admin = await createUser('ADMIN');
  user = await createUser('USER');
});
afterAll(() => pool.end());

describe('POST /api/events', () => {
  it('lets an admin create an event and returns it with an id', async () => {
    const payload = eventPayload();
    const res = await request(app).post('/api/events').set('Authorization', admin.auth).send(payload);

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      id: expect.any(String),
      code: 'ROCK-2027',
      name: 'Rock Night',
      venue: 'Phoenix Arena, Lucknow',
      category: 'CONCERT',
      price: 1499.5,
      seatsAvailable: 200,
    });
    expect(new Date(res.body.startsAt).toISOString()).toBe(payload.startsAt);
  });

  it('requires authentication (401)', async () => {
    const res = await request(app).post('/api/events').send(eventPayload());
    expect(res.status).toBe(401);
  });

  it('rejects an invalid token (401)', async () => {
    const res = await request(app).post('/api/events').set('Authorization', 'Bearer garbage').send(eventPayload());
    expect(res.status).toBe(401);
  });

  it('forbids non-admin users (403)', async () => {
    const res = await request(app).post('/api/events').set('Authorization', user.auth).send(eventPayload());
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('rejects a duplicate event code with a clear 409 error', async () => {
    await request(app).post('/api/events').set('Authorization', admin.auth).send(eventPayload());
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', admin.auth)
      .send(eventPayload({ code: 'rock-2027', name: 'Another' }));

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUPLICATE_EVENT_CODE');
    expect(res.body.error.message).toMatch(/rock-2027/i);
  });

  it.each([
    ['unknown category', { category: 'OPERA' }],
    ['negative price', { price: -1 }],
    ['fractional seats', { seatsAvailable: 10.5 }],
    ['negative seats', { seatsAvailable: -5 }],
    ['date in the past', { startsAt: daysFromNow(-1).toISOString() }],
    ['invalid date', { startsAt: 'tomorrow-ish' }],
    ['empty name', { name: '' }],
    ['missing code', { code: undefined }],
  ])('rejects %s with 400', async (_label, override) => {
    const res = await request(app).post('/api/events').set('Authorization', admin.auth).send(eventPayload(override));
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('GET /api/events/:id', () => {
  it('returns a single event to any logged-in user', async () => {
    const id = await createEvent({ name: 'Jazz Evening' });
    const res = await request(app).get(`/api/events/${id}`).set('Authorization', user.auth);
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Jazz Evening');
  });

  it('returns 404 for an unknown event', async () => {
    const res = await request(app)
      .get('/api/events/00000000-0000-0000-0000-000000000000')
      .set('Authorization', user.auth);
    expect(res.status).toBe(404);
  });

  it('returns 400 for a malformed id', async () => {
    const res = await request(app).get('/api/events/not-a-uuid').set('Authorization', user.auth);
    expect(res.status).toBe(400);
  });
});

describe('PUT /api/events/:id', () => {
  it('lets an admin update event details', async () => {
    const id = await createEvent({ code: 'OLD-1', price: 100 });
    const res = await request(app)
      .put(`/api/events/${id}`)
      .set('Authorization', admin.auth)
      .send({ name: 'Renamed Event', price: 250 });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id, code: 'OLD-1', name: 'Renamed Event', price: 250 });
  });

  it('allows an event to keep its own code', async () => {
    const id = await createEvent({ code: 'KEEP-1' });
    const res = await request(app)
      .put(`/api/events/${id}`)
      .set('Authorization', admin.auth)
      .send({ code: 'KEEP-1', name: 'Same code' });
    expect(res.status).toBe(200);
  });

  it("rejects changing the code to another event's code", async () => {
    await createEvent({ code: 'TAKEN-1' });
    const id = await createEvent({ code: 'MINE-1' });
    const res = await request(app).put(`/api/events/${id}`).set('Authorization', admin.auth).send({ code: 'taken-1' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUPLICATE_EVENT_CODE');
  });

  it('forbids non-admins', async () => {
    const id = await createEvent();
    const res = await request(app).put(`/api/events/${id}`).set('Authorization', user.auth).send({ name: 'X' });
    expect(res.status).toBe(403);
  });

  it('returns 404 for an unknown event', async () => {
    const res = await request(app)
      .put('/api/events/00000000-0000-0000-0000-000000000000')
      .set('Authorization', admin.auth)
      .send({ name: 'X' });
    expect(res.status).toBe(404);
  });

  it('rejects an empty update body', async () => {
    const id = await createEvent();
    const res = await request(app).put(`/api/events/${id}`).set('Authorization', admin.auth).send({});
    expect(res.status).toBe(400);
  });
});

describe('DELETE /api/events/:id', () => {
  it('lets an admin delete an event', async () => {
    const id = await createEvent();
    const res = await request(app).delete(`/api/events/${id}`).set('Authorization', admin.auth);
    expect(res.status).toBe(204);
    const after = await request(app).get(`/api/events/${id}`).set('Authorization', admin.auth);
    expect(after.status).toBe(404);
  });

  it('forbids non-admins', async () => {
    const id = await createEvent();
    const res = await request(app).delete(`/api/events/${id}`).set('Authorization', user.auth);
    expect(res.status).toBe(403);
  });

  it('returns 404 for an unknown event', async () => {
    const res = await request(app)
      .delete('/api/events/00000000-0000-0000-0000-000000000000')
      .set('Authorization', admin.auth);
    expect(res.status).toBe(404);
  });
});
