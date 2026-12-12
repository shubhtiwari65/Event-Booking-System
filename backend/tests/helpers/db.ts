import { pool } from '../../src/db/pool';

/** Wipes all application data between tests so each test starts clean. */
export async function resetDb() {
  await pool.query('TRUNCATE bookings, events, users RESTART IDENTITY CASCADE');
}

export { pool };
