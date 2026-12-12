import { Router } from 'express';
import { validate } from '../../middleware/validate';
import { loginSchema, registerSchema } from './auth.schema';
import type { AuthService } from './auth.service';

/** POST /api/auth/register and POST /api/auth/login */
export function createAuthRouter(auth: AuthService) {
  const router = Router();

  router.post('/register', validate(registerSchema), async (_req, res) => {
    res.status(201).json(await auth.register(res.locals.body));
  });

  router.post('/login', validate(loginSchema), async (_req, res) => {
    res.json(await auth.login(res.locals.body));
  });

  return router;
}
