import { conflict, notFound } from '../../errors/AppError';
import { systemClock, type Clock } from '../../lib/clock';
import type { Event, EventRepository } from './event.repository';
import type { CreateEventInput, UpdateEventInput } from './event.schema';

const PG_UNIQUE_VIOLATION = '23505';

const duplicateCode = (code: string) =>
  conflict('DUPLICATE_EVENT_CODE', `An event with code "${code}" already exists`);

/** Event management and discovery use cases. */
export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly clock: Clock = systemClock,
  ) {}

  async create(input: CreateEventInput): Promise<Event> {
    await this.assertCodeAvailable(input.code);
    return this.guardUniqueCode(input.code, () => this.events.create(input));
  }

  async getById(id: string): Promise<Event> {
    const event = await this.events.findById(id);
    if (!event) throw notFound('Event not found');
    return event;
  }

  async update(id: string, changes: UpdateEventInput): Promise<Event> {
    await this.getById(id);
    if (changes.code) await this.assertCodeAvailable(changes.code, id);
    const updated = await this.guardUniqueCode(changes.code ?? '', () => this.events.update(id, changes));
    if (!updated) throw notFound('Event not found');
    return updated;
  }

  async delete(id: string): Promise<void> {
    const deleted = await this.events.delete(id);
    if (!deleted) throw notFound('Event not found');
  }

  /** Rejects a code already used by a different event (case-insensitive). */
  private async assertCodeAvailable(code: string, exceptEventId?: string) {
    const existing = await this.events.findByCode(code);
    if (existing && existing.id !== exceptEventId) throw duplicateCode(code);
  }

  /** Turns a database unique-index violation (concurrent insert) into the same clear 409. */
  private async guardUniqueCode<T>(code: string, write: () => Promise<T>): Promise<T> {
    try {
      return await write();
    } catch (error: any) {
      if (error?.code === PG_UNIQUE_VIOLATION) throw duplicateCode(code);
      throw error;
    }
  }
}
