import { pool, type Queryable } from '../../db/pool';
import type { Role } from '../../lib/token';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: Date;
}

export interface UserWithPassword extends User {
  passwordHash: string;
}

export interface NewUser {
  name: string;
  email: string;
  passwordHash: string;
  role?: Role;
}

const toUser = (row: any): UserWithPassword => ({
  id: row.id,
  name: row.name,
  email: row.email,
  role: row.role,
  createdAt: row.created_at,
  passwordHash: row.password_hash,
});

/** Data access for the users table. */
export class UserRepository {
  constructor(private readonly db: Queryable = pool) {}

  async findByEmail(email: string): Promise<UserWithPassword | null> {
    const { rows } = await this.db.query('SELECT * FROM users WHERE email = $1', [email]);
    return rows[0] ? toUser(rows[0]) : null;
  }

  async create(user: NewUser): Promise<UserWithPassword> {
    const { rows } = await this.db.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [user.name, user.email, user.passwordHash, user.role ?? 'USER'],
    );
    return toUser(rows[0]);
  }
}
