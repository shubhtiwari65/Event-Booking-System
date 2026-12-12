import pg from 'pg';
import { env } from '../config/env';

// NUMERIC columns (prices) arrive as strings by default; parse them to numbers.
pg.types.setTypeParser(1700, (value) => Number(value));

/** Anything that can run a query: the pool itself or a transaction client. */
export interface Queryable {
  query<R extends pg.QueryResultRow = any>(text: string, params?: unknown[]): Promise<pg.QueryResult<R>>;
}

export const pool = new pg.Pool({ connectionString: env.databaseUrl });

/**
 * Runs `work` inside a single database transaction.
 * Commits on success, rolls back on any thrown error, always releases the client.
 */
export async function withTransaction<T>(work: (client: Queryable) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export type TransactionRunner = typeof withTransaction;
