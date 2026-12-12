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
}
