import { pool, type Queryable } from '../../db/pool';

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface Booking {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: Date;
  cancelledAt: Date | null;
}

/** A booking joined with the event summary needed by the "My Bookings" page. */
export interface BookingWithEvent extends Booking {
  event: { id: string; code: string; name: string; venue: string; category: string; startsAt: Date };
}

export interface NewBooking {
  userId: string;
  eventId: string;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
}

export const toBooking = (row: any): Booking => ({
  id: row.id,
  userId: row.user_id,
  eventId: row.event_id,
  tickets: row.tickets,
  unitPrice: row.unit_price,
  totalPrice: row.total_price,
  status: row.status,
  bookedAt: row.booked_at,
  cancelledAt: row.cancelled_at,
});

/** Data access for the bookings table. */
export class BookingRepository {
  constructor(private readonly db: Queryable = pool) {}

  async create(booking: NewBooking, db: Queryable = this.db): Promise<Booking> {
    const { rows } = await db.query(
      `INSERT INTO bookings (user_id, event_id, tickets, unit_price, total_price)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [booking.userId, booking.eventId, booking.tickets, booking.unitPrice, booking.totalPrice],
    );
    return toBooking(rows[0]);
  }

  /** Locks the booking row so concurrent cancellations are serialised. */
  async findByIdForUpdate(id: string, db: Queryable): Promise<Booking | null> {
    const { rows } = await db.query('SELECT * FROM bookings WHERE id = $1 FOR UPDATE', [id]);
    return rows[0] ? toBooking(rows[0]) : null;
  }

  async markCancelled(id: string, db: Queryable = this.db): Promise<Booking> {
    const { rows } = await db.query(
      `UPDATE bookings SET status = 'CANCELLED', cancelled_at = now() WHERE id = $1 RETURNING *`,
      [id],
    );
    return toBooking(rows[0]);
  }

  /** A user's bookings with event details, newest first. */
  async findByUser(userId: string): Promise<BookingWithEvent[]> {
    const { rows } = await this.db.query(
      `SELECT b.*, e.code AS e_code, e.name AS e_name, e.venue AS e_venue,
              e.category AS e_category, e.starts_at AS e_starts_at
         FROM bookings b
         JOIN events e ON e.id = b.event_id
        WHERE b.user_id = $1
        ORDER BY b.booked_at DESC`,
      [userId],
    );
    return rows.map((row) => ({
      ...toBooking(row),
      event: {
        id: row.event_id,
        code: row.e_code,
        name: row.e_name,
        venue: row.e_venue,
        category: row.e_category,
        startsAt: row.e_starts_at,
      },
    }));
  }
}
