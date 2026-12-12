import { pool, type Queryable } from '../../db/pool';
import type { Category, CreateEventInput, UpdateEventInput } from './event.schema';

export interface Event {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: Category;
  startsAt: Date;
  price: number;
  seatsAvailable: number;
  createdAt: Date;
  updatedAt: Date;
}

/** Filters understood by `EventRepository.search`, all combined with AND. */
export interface EventFilters {
  name?: string;
  venue?: string;
  category?: Category;
  from?: Date;
  to?: Date;
  minPrice?: number;
  maxPrice?: number;
}

export const toEvent = (row: any): Event => ({
  id: row.id,
  code: row.code,
  name: row.name,
  venue: row.venue,
  category: row.category,
  startsAt: row.starts_at,
  price: row.price,
  seatsAvailable: row.seats_available,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

/** Maps API field names to database columns for partial updates. */
const COLUMNS: Record<keyof UpdateEventInput, string> = {
  code: 'code',
  name: 'name',
  venue: 'venue',
  category: 'category',
  startsAt: 'starts_at',
  price: 'price',
  seatsAvailable: 'seats_available',
};

/** Escapes LIKE wildcards so user input is matched literally. */
const likePattern = (text: string) => `%${text.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

/** Data access for the events table. Methods accept an optional transaction client. */
export class EventRepository {
  constructor(private readonly db: Queryable = pool) {}

  async create(input: CreateEventInput): Promise<Event> {
    const { rows } = await this.db.query(
      `INSERT INTO events (code, name, venue, category, starts_at, price, seats_available)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [input.code, input.name, input.venue, input.category, input.startsAt, input.price, input.seatsAvailable],
    );
    return toEvent(rows[0]);
  }

  async findById(id: string, db: Queryable = this.db): Promise<Event | null> {
    const { rows } = await db.query('SELECT * FROM events WHERE id = $1', [id]);
    return rows[0] ? toEvent(rows[0]) : null;
  }

  /** Locks the event row until the surrounding transaction ends (prevents overbooking races). */
  async findByIdForUpdate(id: string, db: Queryable): Promise<Event | null> {
    const { rows } = await db.query('SELECT * FROM events WHERE id = $1 FOR UPDATE', [id]);
    return rows[0] ? toEvent(rows[0]) : null;
  }

  async findByCode(code: string): Promise<Event | null> {
    const { rows } = await this.db.query('SELECT * FROM events WHERE UPPER(code) = UPPER($1)', [code]);
    return rows[0] ? toEvent(rows[0]) : null;
  }

  /** Returns events matching all filters, soonest first. */
  async search(filters: EventFilters): Promise<Event[]> {
    const where: string[] = [];
    const params: unknown[] = [];
    const add = (sql: string, value: unknown) => {
      params.push(value);
      where.push(sql.replace('?', `$${params.length}`));
    };

    if (filters.name) add(`name ILIKE ?`, likePattern(filters.name));
    if (filters.venue) add(`venue ILIKE ?`, likePattern(filters.venue));
    if (filters.category) add(`category = ?`, filters.category);
    if (filters.from) add(`starts_at >= ?`, filters.from);
    if (filters.to) add(`starts_at <= ?`, filters.to);
    if (filters.minPrice !== undefined) add(`price >= ?`, filters.minPrice);
    if (filters.maxPrice !== undefined) add(`price <= ?`, filters.maxPrice);

    const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const { rows } = await this.db.query(`SELECT * FROM events ${clause} ORDER BY starts_at ASC, name ASC`, params);
    return rows.map(toEvent);
  }

  async update(id: string, changes: UpdateEventInput): Promise<Event | null> {
    const entries = Object.entries(changes).filter(([, v]) => v !== undefined) as [keyof UpdateEventInput, unknown][];
    const sets = entries.map(([key], i) => `${COLUMNS[key]} = $${i + 2}`);
    const { rows } = await this.db.query(
      `UPDATE events SET ${sets.join(', ')}, updated_at = now() WHERE id = $1 RETURNING *`,
      [id, ...entries.map(([, v]) => v)],
    );
    return rows[0] ? toEvent(rows[0]) : null;
  }

  async delete(id: string): Promise<boolean> {
    const { rowCount } = await this.db.query('DELETE FROM events WHERE id = $1', [id]);
    return (rowCount ?? 0) > 0;
  }

  /** Adjusts seats by `delta` (positive to add, negative to remove). */
  async changeSeats(id: string, delta: number, db: Queryable = this.db): Promise<Event | null> {
    const { rows } = await db.query(
      `UPDATE events SET seats_available = seats_available + $2, updated_at = now() WHERE id = $1 RETURNING *`,
      [id, delta],
    );
    return rows[0] ? toEvent(rows[0]) : null;
  }
}
