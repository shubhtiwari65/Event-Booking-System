import { z } from 'zod';

export const CATEGORIES = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'] as const;
export type Category = (typeof CATEGORIES)[number];

const category = z
  .string()
  .trim()
  .toUpperCase()
  .pipe(z.enum(CATEGORIES, { message: `must be one of ${CATEGORIES.join(', ')}` }));

const futureDate = z.coerce
  .date({ message: 'must be a valid date-time' })
  .refine((d) => d.getTime() > Date.now(), 'must be in the future');

const price = z.number({ message: 'must be a number' }).min(0, 'cannot be negative').max(10_000_000);

const seats = z.number({ message: 'must be a number' }).int('must be a whole number').min(0, 'cannot be negative');

const eventFields = {
  code: z.string().trim().min(1, 'is required').max(40).regex(/^[A-Za-z0-9_-]+$/, 'may only contain letters, numbers, - and _'),
  name: z.string().trim().min(1, 'is required').max(200),
  venue: z.string().trim().min(1, 'is required').max(200),
  category,
  startsAt: futureDate,
  price,
  seatsAvailable: seats,
};

export const createEventSchema = z.object(eventFields);

export const updateEventSchema = z
  .object(eventFields)
  .partial()
  .refine((body) => Object.keys(body).length > 0, 'provide at least one field to update');

export const idParamSchema = z.object({ id: z.uuid('must be a valid id') });

/** Search filters; every filter is optional and they are combined with AND. */
export const searchEventsSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    venue: z.string().trim().min(1).optional(),
    category: category.optional(),
    from: z.coerce.date({ message: 'must be a valid date' }).optional(),
    to: z.coerce.date({ message: 'must be a valid date' }).optional(),
    minPrice: z.coerce.number().min(0).optional(),
    maxPrice: z.coerce.number().min(0).optional(),
  })
  .refine((q) => !(q.from && q.to) || q.from <= q.to, { message: 'from must be before to', path: ['from'] })
  .refine((q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice, {
    message: 'minPrice must not exceed maxPrice',
    path: ['minPrice'],
  });

export const addSeatsSchema = z.object({
  seats: z.number({ message: 'must be a number' }).int('must be a whole number').min(1, 'must be at least 1').max(100_000),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type SearchEventsInput = z.infer<typeof searchEventsSchema>;
