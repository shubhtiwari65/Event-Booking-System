import { describe, expect, it, vi } from 'vitest';
import type { PasswordHasher } from '../../src/lib/password';
import { AuthService } from '../../src/modules/auth/auth.service';
import type { UserRepository } from '../../src/modules/auth/user.repository';

const hasher: PasswordHasher = { hash: async (p) => `hashed:${p}`, verify: async (p, h) => h === `hashed:${p}` };

describe('AuthService (unit)', () => {
  it('maps a concurrent duplicate-email insert to EMAIL_TAKEN instead of a 500', async () => {
    const users = {
      findByEmail: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockRejectedValue(Object.assign(new Error('duplicate key'), { code: '23505' })),
    } as unknown as UserRepository;

    await expect(
      new AuthService(users, hasher).register({ name: 'A', email: 'a@b.com', password: 'secret123' }),
    ).rejects.toMatchObject({ status: 409, code: 'EMAIL_TAKEN' });
  });

  it('re-throws unexpected repository errors', async () => {
    const users = {
      findByEmail: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockRejectedValue(new Error('connection lost')),
    } as unknown as UserRepository;

    await expect(
      new AuthService(users, hasher).register({ name: 'A', email: 'a@b.com', password: 'secret123' }),
    ).rejects.toThrow('connection lost');
  });
});
