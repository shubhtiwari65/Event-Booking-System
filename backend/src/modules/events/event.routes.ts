import { Router } from 'express';
import { authenticate, requireAdmin } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { addSeatsSchema, createEventSchema, idParamSchema, searchEventsSchema, updateEventSchema } from './event.schema';
import type { EventService } from './event.service';

/** All /api/events routes. Every route requires login; writes require an admin. */
export function createEventRouter(events: EventService) {
  const router = Router();
  router.use(authenticate);

  router.get('/', async (_req, res) => {
    res.json(await events.listUpcoming());
  });

  // Declared before "/:id" so "search" is not mistaken for an id.
  router.get('/search', validate(searchEventsSchema, 'query'), async (_req, res) => {
    res.json(await events.search(res.locals.query));
  });

  router.get('/:id', validate(idParamSchema, 'params'), async (_req, res) => {
    res.json(await events.getById(res.locals.params.id));
  });

  router.post('/', requireAdmin, validate(createEventSchema), async (_req, res) => {
    res.status(201).json(await events.create(res.locals.body));
  });

  router.put('/:id', requireAdmin, validate(idParamSchema, 'params'), validate(updateEventSchema), async (_req, res) => {
    res.json(await events.update(res.locals.params.id, res.locals.body));
  });

  router.delete('/:id', requireAdmin, validate(idParamSchema, 'params'), async (_req, res) => {
    await events.delete(res.locals.params.id);
    res.status(204).end();
  });

  router.post(
    '/:id/add-seats',
    requireAdmin,
    validate(idParamSchema, 'params'),
    validate(addSeatsSchema),
    async (_req, res) => {
      res.json(await events.addSeats(res.locals.params.id, res.locals.body.seats));
    },
  );

  return router;
}
