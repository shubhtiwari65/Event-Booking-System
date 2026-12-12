import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';
import { badRequest } from '../errors/AppError';

type Source = 'body' | 'query' | 'params';

/**
 * Validates (and coerces) one part of the request against a Zod schema.
 * The parsed value is stored on `res.locals[source]` so handlers get typed, clean data.
 */
export const validate =
  (schema: ZodType, source: Source = 'body'): RequestHandler =>
  (req, res, next) => {
    const result = schema.safeParse(req[source] ?? {});
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      const summary = details.map((d) => (d.field ? `${d.field}: ${d.message}` : d.message)).join('; ');
      next(badRequest('VALIDATION_ERROR', summary, details));
      return;
    }
    res.locals[source] = result.data;
    next();
  };
