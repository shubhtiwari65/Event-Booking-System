import { env } from '../config/env';
import { bcryptHasher } from '../lib/password';
import { migrate } from './migrate';
import { pool } from './pool';

const DAY = 24 * 60 * 60 * 1000;
const inDays = (days: number, hour = 19) => {
  const d = new Date(Date.now() + days * DAY);
  d.setHours(hour, 0, 0, 0);
  return d;
};

/** Demo events covering every category, one sold out and one already past. */
const SAMPLE_EVENTS = [
  { code: 'ARIJIT-LKO-27', name: 'Arijit Singh Live', venue: 'Ekana Arena, Lucknow', category: 'CONCERT', startsAt: inDays(12), price: 2499, seats: 400 },
  { code: 'JSCONF-IN-27', name: 'JSConf India', venue: 'Bangalore International Exhibition Centre', category: 'CONFERENCE', startsAt: inDays(25, 9), price: 3999, seats: 250 },
  { code: 'IPL-FINAL-27', name: 'T20 League Final', venue: 'Narendra Modi Stadium, Ahmedabad', category: 'SPORTS', startsAt: inDays(40, 19), price: 1800, seats: 1200 },
  { code: 'HAMLET-DEL-27', name: 'Hamlet — An Indian Retelling', venue: 'Kamani Auditorium, New Delhi', category: 'THEATRE', startsAt: inDays(8, 18), price: 900, seats: 120 },
  { code: 'JAZZ-MUM-27', name: 'Monsoon Jazz Nights', venue: 'NCPA, Mumbai', category: 'CONCERT', startsAt: inDays(18, 20), price: 1500, seats: 0 },
  { code: 'AI-SUMMIT-27', name: 'Applied AI Summit', venue: 'HICC, Hyderabad', category: 'CONFERENCE', startsAt: inDays(33, 10), price: 4999, seats: 300 },
  { code: 'MARATHON-KNP', name: 'Kanpur City Marathon', venue: 'Green Park, Kanpur', category: 'SPORTS', startsAt: inDays(15, 6), price: 499, seats: 2000 },
  { code: 'COMEDY-PAST', name: 'Stand-up Special (Last Season)', venue: 'Canvas Laugh Club, Noida', category: 'THEATRE', startsAt: inDays(-3), price: 699, seats: 50 },
];

/** Idempotent: safe to run repeatedly. Creates the admin, a demo user and sample events. */
async function seed() {
  await migrate();

  const upsertUser = async (name: string, email: string, password: string, role: 'USER' | 'ADMIN') => {
    await pool.query(
      `INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO NOTHING`,
      [name, email.toLowerCase(), await bcryptHasher.hash(password), role],
    );
  };
  await upsertUser('Admin', env.adminEmail, env.adminPassword, 'ADMIN');
  await upsertUser('Demo User', 'user@example.com', 'User@12345', 'USER');

  for (const e of SAMPLE_EVENTS) {
    await pool.query(
      `INSERT INTO events (code, name, venue, category, starts_at, price, seats_available)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (UPPER(code)) DO NOTHING`,
      [e.code, e.name, e.venue, e.category, e.startsAt, e.price, e.seats],
    );
  }
  console.log(`Seeded admin (${env.adminEmail}), demo user (user@example.com) and ${SAMPLE_EVENTS.length} events.`);
}

seed()
  .then(() => pool.end())
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
