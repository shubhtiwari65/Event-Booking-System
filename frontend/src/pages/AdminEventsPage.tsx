import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ApiError } from '../api/client';
import { api } from '../api/endpoints';
import type { EventInput, EventItem } from '../api/types';
import { CategoryBadge } from '../components/CategoryBadge';
import { EventForm } from '../components/EventForm';
import { Field, FormError } from '../components/Field';
import { Modal } from '../components/Modal';
import { StatusBanner } from '../components/StatusBanner';
import { hasStarted } from '../lib/eventStatus';
import { formatDateTime, formatPrice } from '../lib/format';

type Panel = { kind: 'create' } | { kind: 'edit'; event: EventItem } | { kind: 'seats'; event: EventItem } | null;

// Admins manage past events too, so list from well before any real event.
const ALL_EVENTS = { from: '2000-01-01' };

/** Admin console: every event in a table, with create, edit, delete and add-seats actions. */
export function AdminEventsPage() {
  const queryClient = useQueryClient();
  const [panel, setPanel] = useState<Panel>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const events = useQuery({ queryKey: ['events', 'admin'], queryFn: () => api.listEvents(ALL_EVENTS) });

  const done = (message: string) => {
    setPanel(null);
    setNotice(message);
    queryClient.invalidateQueries({ queryKey: ['events'] });
  };

  const [error, setError] = useState<string | null>(null);

  const remove = useMutation({
    mutationFn: (e: EventItem) => api.deleteEvent(e.id),
    onSuccess: (_d, e) => done(`Deleted ${e.name}.`),
    onError: (err) => {
      setNotice(null);
      setError(err instanceof ApiError ? err.message : 'Deleting failed. Try again.');
    },
  });

  const save = async (input: EventInput) => {
    if (panel?.kind === 'edit') {
      await api.updateEvent(panel.event.id, input);
      done(`Saved changes to ${input.name}.`);
    } else {
      await api.createEvent(input);
      done(`Created ${input.name}.`);
    }
  };

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-5xl font-bold">Manage events</h1>
          <p className="text-muted mt-2">Past events stay listed so their bookings remain traceable.</p>
        </div>
        <button type="button" onClick={() => { setError(null); setPanel({ kind: 'create' }); }}
          className="bg-marigold hover:bg-marigold-deep rounded-full px-5 py-2.5 font-semibold">
          New event
        </button>
      </header>

      <StatusBanner message={notice} onDismiss={() => setNotice(null)} />
      {error && <p role="alert" className="bg-concert/10 text-concert mt-6 rounded-2xl px-5 py-4">{error}</p>}

      <section className="mt-8 overflow-x-auto rounded-3xl bg-white shadow-[0_1px_0_var(--color-line)]" aria-label="All events">
        {events.isPending && <p className="text-muted p-6">Loading events…</p>}
        {events.data && (
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="text-muted border-line border-b">
              <tr>
                <th scope="col" className="px-5 py-3 font-medium">Event</th>
                <th scope="col" className="px-3 py-3 font-medium">When</th>
                <th scope="col" className="px-3 py-3 text-right font-medium">Price</th>
                <th scope="col" className="px-3 py-3 text-right font-medium">Seats</th>
                <th scope="col" className="px-5 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {events.data.map((e) => (
                <tr key={e.id} className="border-line/70 border-b last:border-0">
                  <td className="px-5 py-4">
                    <p className="font-semibold">{e.name}</p>
                    <p className="text-muted flex flex-wrap gap-x-3 text-xs">
                      <span>{e.code}</span>
                      <CategoryBadge category={e.category} />
                    </p>
                  </td>
                  <td className="px-3 py-4">
                    {formatDateTime(e.startsAt)}
                    {hasStarted(e.startsAt) && <span className="text-muted block text-xs">Started</span>}
                  </td>
                  <td className="px-3 py-4 text-right tabular-nums">{formatPrice(e.price)}</td>
                  <td className={`px-3 py-4 text-right tabular-nums ${e.seatsAvailable === 0 ? 'text-concert font-semibold' : ''}`}>
                    {e.seatsAvailable === 0 ? 'Sold out' : e.seatsAvailable}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex justify-end gap-1">
                      <button type="button" aria-label={`Add seats to ${e.name}`} onClick={() => setPanel({ kind: 'seats', event: e })}
                        className="hover:bg-line/60 rounded-lg px-2.5 py-1.5 font-medium">Add seats</button>
                      <button type="button" aria-label={`Edit ${e.name}`} onClick={() => setPanel({ kind: 'edit', event: e })}
                        className="hover:bg-line/60 rounded-lg px-2.5 py-1.5 font-medium">Edit</button>
                      <button type="button" aria-label={`Delete ${e.name}`}
                        onClick={() => { setError(null); if (window.confirm(`Delete ${e.name}? Its bookings are deleted too.`)) remove.mutate(e); }}
                        className="text-concert hover:bg-concert/10 rounded-lg px-2.5 py-1.5 font-medium">Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {events.data?.length === 0 && <p className="text-muted p-6">No events yet. Create the first one.</p>}
      </section>

      {(panel?.kind === 'create' || panel?.kind === 'edit') && (
        <Modal title={panel.kind === 'edit' ? `Edit ${panel.event.name}` : 'New event'} onClose={() => setPanel(null)}>
          <EventForm initial={panel.kind === 'edit' ? panel.event : undefined} onSubmit={save} />
        </Modal>
      )}
      {panel?.kind === 'seats' && (
        <AddSeatsDialog
          event={panel.event}
          onClose={() => setPanel(null)}
          onAdded={(updated, seats) => done(`Added ${seats} seats to ${updated.name}. ${updated.seatsAvailable} now available.`)}
        />
      )}
    </>
  );
}

function AddSeatsDialog({ event, onClose, onAdded }: { event: EventItem; onClose: () => void; onAdded: (e: EventItem, seats: number) => void }) {
  const [seats, setSeats] = useState('');
  const [error, setError] = useState<string | null>(null);
  const count = Number(seats);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!Number.isInteger(count) || count < 1) return setError('Enter a whole number of at least 1.');
    try {
      onAdded(await api.addSeats(event.id, count), count);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Adding seats failed.');
    }
  };

  return (
    <Modal title={`Add seats to ${event.name}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <p className="text-muted text-sm">Currently {event.seatsAvailable} seats available.</p>
        <Field id="seats" label="Seats to add" type="number" min={1} step={1} value={seats} onChange={(e) => setSeats(e.target.value)} />
        <FormError message={error} />
        <button type="submit" className="bg-ink hover:bg-ink-soft w-full rounded-full py-3 font-semibold text-white">Add seats</button>
      </form>
    </Modal>
  );
}
