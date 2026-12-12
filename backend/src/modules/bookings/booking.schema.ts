import { z } from 'zod';

/** Body of POST /api/events/:id/book. Must be a real JSON number, not a numeric string. */
export const bookTicketsSchema = z.object({
  tickets: z
    .number({ message: 'must be a whole number of at least 1' })
    .int('must be a whole number')
    .min(1, 'must be at least 1')
    .max(10_000, 'is too large'),
});

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
