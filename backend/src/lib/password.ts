import bcrypt from 'bcryptjs';

/** Hashes and verifies passwords. Kept behind an interface so it can be swapped or faked. */
export interface PasswordHasher {
  hash(plain: string): Promise<string>;
  verify(plain: string, hash: string): Promise<boolean>;
}

// Lower cost in tests keeps the suite fast; production uses the bcrypt default of 10.
const COST = process.env.VITEST ? 4 : 10;

export const bcryptHasher: PasswordHasher = {
  hash: (plain) => bcrypt.hash(plain, COST),
  verify: (plain, hash) => bcrypt.compare(plain, hash),
};
