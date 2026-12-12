import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { pool, resetDb } from '../helpers/db';
import { createEvent, createUser, daysFromNow } from '../helpers/factories';

const app = createApp();
let user: Awaited<ReturnType<typeof createUser>>;

beforeEach(async () => {
  await resetDb();
  user = await createUser('USER');
  await createEvent({ code: 'PAST', name: 'Last Year Gala', startsAt: daysFromNow(-5), category: 'THEATRE' });
  await createEvent({ code: 'ROCK', name: 'Rock Night', venue: 'Phoenix Arena', category: 'CONCERT', startsAt: daysFromNow(20), price: 1500 });
  await createEvent({ code: 'DEV', name: 'DevConf 2027', venue: 'Expo Centre', category: 'CONFERENCE', startsAt: daysFromNow(5), price: 3000 });
  await createEvent({ code: 'IPL', name: 'Cricket Final', venue: 'Ekana Stadium', category: 'SPORTS', startsAt: daysFromNow(40), price: 800 });
});
afterAll(() => pool.end());

const search = (query: Record<string, string | number>) =>
  request(app).get('/api/events/search').query(query).set('Authorization', user.auth);
const codes = (res: request.Response) => res.body.map((e: { code: string }) => e.code);

describe('GET /api/events', () => {
  it('lists only upcoming events, soonest first', async () => {
    const res = await request(app).get('/api/events').set('Authorization', user.auth);
    expect(res.status).toBe(200);
    expect(codes(res)).toEqual(['DEV', 'ROCK', 'IPL']);
  });

  it('requires authentication', async () => {
    const res = await request(app).get('/api/events');
    expect(res.status).toBe(401);
  });
});

describe('GET /api/events/search', () => {
  it('matches part of the name, ignoring case', async () => {
    expect(codes(await search({ name: 'rock' }))).toEqual(['ROCK']);
  });

  it('matches part of the venue', async () => {
    expect(codes(await search({ venue: 'stadium' }))).toEqual(['IPL']);
  });

  it('filters by category (case-insensitive)', async () => {
    expect(codes(await search({ category: 'conference' }))).toEqual(['DEV']);
  });

  it('filters by date range', async () => {
    const res = await search({ from: daysFromNow(10).toISOString(), to: daysFromNow(30).toISOString() });
    expect(codes(res)).toEqual(['ROCK']);
  });

  it('can find past events when an earlier "from" date is given', async () => {
    const res = await search({ from: daysFromNow(-10).toISOString(), to: daysFromNow(1).toISOString() });
    expect(codes(res)).toEqual(['PAST']);
  });

  it('filters by price range (inclusive)', async () => {
    expect(codes(await search({ minPrice: 800, maxPrice: 1500 }))).toEqual(['ROCK', 'IPL']);
  });

  it('combines several filters', async () => {
    expect(codes(await search({ category: 'CONCERT', maxPrice: 1000 }))).toEqual([]);
    expect(codes(await search({ category: 'CONCERT', maxPrice: 2000 }))).toEqual(['ROCK']);
  });

  it('treats LIKE wildcards in the search text literally', async () => {
    expect(codes(await search({ name: '%' }))).toEqual([]);
  });

  it('with no filters returns all upcoming events', async () => {
    expect(codes(await search({}))).toEqual(['DEV', 'ROCK', 'IPL']);
  });

  it.each([
    ['min price above max price', { minPrice: 100, maxPrice: 50 }],
    ['from after to', { from: daysFromNow(10).toISOString(), to: daysFromNow(1).toISOString() }],
    ['an invalid date', { from: 'not-a-date' }],
    ['an unknown category', { category: 'OPERA' }],
    ['a negative price', { minPrice: -1 }],
  ])('rejects %s with 400', async (_label, query) => {
    const res = await search(query);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});
