import type { RequestHandler } from 'express';
import { forbidden, unauthorized } from '../errors/AppError';
import { tokenService, type AuthUser } from '../lib/token';

declare module 'express-serve-static-core' {
  interface Request {
    /** Set by `authenticate` for requests carrying a valid bearer token. */
    user?: AuthUser;
  }
}

/** Requires a valid `Authorization: Bearer <jwt>` header. */
export const authenticate: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization ?? '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    next(unauthorized());
    return;
  }
  const user = tokenService.verify(token);
  if (!user) {
    next(unauthorized('Invalid or expired token'));
    return;
  }
  req.user = user;
  next();
};

/** Must run after `authenticate`; allows only admins through. */
export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (req.user?.role !== 'ADMIN') {
    next(forbidden('Admin access required'));
    return;
  }
  next();
};
