import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';

export type Role = 'USER' | 'ADMIN';

/** The identity carried inside a JWT and attached to authenticated requests. */
export interface AuthUser {
  id: string;
  role: Role;
}

/** Issues and verifies signed JSON Web Tokens. */
export const tokenService = {
  sign(user: AuthUser): string {
    return jwt.sign({ role: user.role }, env.jwtSecret, {
      subject: user.id,
      expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'],
    });
  },

  /** Returns the identity in the token, or null when it is invalid or expired. */
  verify(token: string): AuthUser | null {
    try {
      const payload = jwt.verify(token, env.jwtSecret) as jwt.JwtPayload;
      if (!payload.sub || (payload.role !== 'USER' && payload.role !== 'ADMIN')) return null;
      return { id: payload.sub, role: payload.role };
    } catch {
      return null;
    }
  },
};
