import { describe, expect, it, vi } from 'vitest';
import { fixedClock } from '../../src/lib/clock';
import type { EventRepository } from '../../src/modules/events/event.repository';
import { EventService } from '../../src/modules/events/event.service';

const NOW = new Date('2027-03-01T10:00:00Z');

/** A repository double that records the filters it receives. */
const fakeRepo = () => {
  const search = vi.fn().mockResolvedValue([]);
  return { repo: { search } as unknown as EventRepository, search };
};

describe('EventService (unit)', () => {
  it('lists upcoming events using the injected clock as the lower bound', async () => {
    const { repo, search } = fakeRepo();
    await new EventService(repo, fixedClock(NOW)).listUpcoming();
    expect(search).toHaveBeenCalledWith({ from: NOW });
  });

  it('defaults search to upcoming events when no "from" is given', async () => {
    const { repo, search } = fakeRepo();
    await new EventService(repo, fixedClock(NOW)).search({ name: 'jazz' });
    expect(search).toHaveBeenCalledWith({ name: 'jazz', from: NOW });
  });

  it('respects an explicit "from" date in search', async () => {
    const { repo, search } = fakeRepo();
    const from = new Date('2026-01-01T00:00:00Z');
    await new EventService(repo, fixedClock(NOW)).search({ from });
    expect(search).toHaveBeenCalledWith({ from });
  });
});
