import { randomUUID } from 'node:crypto';
import { tokenService, type Role } from '../../src/lib/token';
import { pool } from './db';

const DAY = 24 * 60 * 60 * 1000;
export const daysFromNow = (days: number) => new Date(Date.now() + days * DAY);

/** Inserts a user directly and returns it together with a valid bearer token. */
export async function createUser(role: Role = 'USER', overrides: { email?: string; name?: string } = {}) {
  const email = overrides.email ?? `${role.toLowerCase()}-${randomUUID()}@example.com`;
  const { rows } = await pool.query(
    `INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, 'not-a-real-hash', $3) RETURNING id`,
    [overrides.name ?? `${role} user`, email, role],
  );
  const id: string = rows[0].id;
  const token = tokenService.sign({ id, role });
  return { id, email, role, token, auth: `Bearer ${token}` };
}

export interface EventSeed {
  code?: string;
  name?: string;
  venue?: string;
  category?: 'CONCERT' | 'CONFERENCE' | 'SPORTS' | 'THEATRE';
  startsAt?: Date;
  price?: number;
  seatsAvailable?: number;
}

/**
 * Inserts an event directly, bypassing API validation.
 * Useful for states the API forbids creating, such as events in the past.
 */
export async function createEvent(seed: EventSeed = {}) {
  const { rows } = await pool.query(
    `INSERT INTO events (code, name, venue, category, starts_at, price, seats_available)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
    [
      seed.code ?? `EVT-${randomUUID().slice(0, 8)}`,
      seed.name ?? 'Sample Event',
      seed.venue ?? 'Main Hall',
      seed.category ?? 'CONCERT',
      seed.startsAt ?? daysFromNow(10),
      seed.price ?? 500,
      seed.seatsAvailable ?? 100,
    ],
  );
  return rows[0].id as string;
}

/** A valid request body for POST /api/events. */
export const eventPayload = (overrides: Record<string, unknown> = {}) => ({
  code: 'ROCK-2027',
  name: 'Rock Night',
  venue: 'Phoenix Arena, Lucknow',
  category: 'CONCERT',
  startsAt: daysFromNow(30).toISOString(),
  price: 1499.5,
  seatsAvailable: 200,
  ...overrides,
});
