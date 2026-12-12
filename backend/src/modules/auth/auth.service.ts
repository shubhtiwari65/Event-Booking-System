import { AppError, conflict } from '../../errors/AppError';
import type { PasswordHasher } from '../../lib/password';
import { tokenService } from '../../lib/token';
import type { LoginInput, RegisterInput } from './auth.schema';
import type { User, UserRepository, UserWithPassword } from './user.repository';

export interface AuthResult {
  token: string;
  user: User;
}

const PG_UNIQUE_VIOLATION = '23505';
const emailTaken = () => conflict('EMAIL_TAKEN', 'An account with this email already exists');

/** Strips the password hash before a user leaves the service layer. */
const toPublicUser = ({ passwordHash: _hash, ...user }: UserWithPassword): User => user;

/** Registration and login use cases. */
export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens = tokenService,
  ) {}

  async register(input: RegisterInput): Promise<AuthResult> {
    if (await this.users.findByEmail(input.email)) {
      throw emailTaken();
    }
    const passwordHash = await this.hasher.hash(input.password);
    // Public registration always creates regular users; admins come from the seed script.
    try {
      const user = await this.users.create({ name: input.name, email: input.email, passwordHash, role: 'USER' });
      return this.issue(user);
    } catch (error: any) {
      // Two simultaneous registrations can both pass the check above; the unique index decides.
      if (error?.code === PG_UNIQUE_VIOLATION) throw emailTaken();
      throw error;
    }
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const user = await this.users.findByEmail(input.email);
    const valid = user ? await this.hasher.verify(input.password, user.passwordHash) : false;
    if (!user || !valid) {
      // Same error for unknown email and wrong password, so accounts cannot be enumerated.
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    }
    return this.issue(user);
  }

  private issue(user: UserWithPassword): AuthResult {
    return { token: this.tokens.sign({ id: user.id, role: user.role }), user: toPublicUser(user) };
  }
}
