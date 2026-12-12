/**
 * Runs once before the whole test run: makes sure the test database schema is current.
 */
export default async function setup() {
  process.env.NODE_ENV = 'test';
  const { migrate } = await import('../../src/db/migrate');
  const { pool } = await import('../../src/db/pool');
  await migrate();
  await pool.end();
}
