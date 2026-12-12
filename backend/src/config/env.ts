import 'dotenv/config';

/**
 * Centralised, typed access to environment configuration.
 * Tests run against TEST_DATABASE_URL so they never touch development data.
 */
const isTest = process.env.NODE_ENV === 'test' || process.env.VITEST === 'true';

export const env = {
  isTest,
  port: Number(process.env.PORT ?? 4000),
  databaseUrl: isTest
    ? process.env.TEST_DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5432/event_booking_test'
    : process.env.DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5432/event_booking',
  jwtSecret: process.env.JWT_SECRET ?? 'dev-only-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '1d',
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
  adminEmail: process.env.ADMIN_EMAIL ?? 'admin@example.com',
  adminPassword: process.env.ADMIN_PASSWORD ?? 'Admin@12345',
};
