import express from 'express';
import request from 'supertest';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app';
import { migrate } from '../../src/db/migrate';
import { errorHandler } from '../../src/middleware/errorHandler';
import { pool } from '../helpers/db';

afterAll(() => pool.end());

describe('error handling', () => {
  it('answers malformed JSON with a 400 INVALID_JSON error', async () => {
    const res = await request(createApp())
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": ');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });

  it('hides unexpected errors behind a generic 500 response', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const app = express();
    app.get('/boom', () => {
      throw new Error('database password is hunter2');
    });
    app.use(errorHandler);

    const res = await request(app).get('/boom');

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' } });
    spy.mockRestore();
  });
});

describe('migrations', () => {
  it('are idempotent: running them again applies nothing new', async () => {
    await migrate();
    const { rows } = await pool.query('SELECT count(*)::int AS n FROM schema_migrations');
    expect(rows[0].n).toBe(1);
  });
});
