import { useState } from 'react';
import { ApiError } from '../api/client';
import { CATEGORIES, type Category, type EventInput, type EventItem } from '../api/types';
import { categoryLabel } from '../lib/format';
import { Field, FormError, SelectField } from './Field';

/** Converts an ISO timestamp to the "YYYY-MM-DDTHH:mm" local value a datetime-local input expects. */
export function toLocalInput(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

interface Props {
  initial?: EventItem;
  onSubmit: (input: EventInput) => Promise<void>;
}

/** Create/edit form for an event. Server validation errors are shown inline. */
export function EventForm({ initial, onSubmit }: Props) {
  const [form, setForm] = useState({
    code: initial?.code ?? '',
    name: initial?.name ?? '',
    venue: initial?.venue ?? '',
    category: (initial?.category ?? 'CONCERT') as Category,
    startsAt: initial ? toLocalInput(initial.startsAt) : '',
    price: initial ? String(initial.price) : '',
    seatsAvailable: initial ? String(initial.seatsAvailable) : '',
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [key]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.startsAt) return setError('Choose a date and time.');
    setBusy(true);
    setError(null);
    try {
      await onSubmit({
        code: form.code.trim(),
        name: form.name.trim(),
        venue: form.venue.trim(),
        category: form.category,
        startsAt: new Date(form.startsAt).toISOString(),
        price: Number(form.price),
        seatsAvailable: Number(form.seatsAvailable),
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Saving failed. Try again.');
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <Field id="ev-code" label="Event code" required value={form.code} onChange={set('code')} hint="Unique, e.g. JAZZ-MUM-27" />
      <SelectField id="ev-category" label="Category" value={form.category} onChange={set('category')}>
        {CATEGORIES.map((c) => (
          <option key={c} value={c}>
            {categoryLabel(c)}
          </option>
        ))}
      </SelectField>
      <Field id="ev-name" label="Name" required value={form.name} onChange={set('name')} className="sm:col-span-2" />
      <Field id="ev-venue" label="Venue" required value={form.venue} onChange={set('venue')} className="sm:col-span-2" />
      <Field id="ev-starts" label="Date and time" type="datetime-local" required value={form.startsAt} onChange={set('startsAt')} className="sm:col-span-2" />
      <Field id="ev-price" label="Ticket price (₹)" type="number" min={0} step="0.01" required value={form.price} onChange={set('price')} />
      <Field id="ev-seats" label="Seats available" type="number" min={0} step="1" required value={form.seatsAvailable} onChange={set('seatsAvailable')} />
      <div className="sm:col-span-2">
        <FormError message={error} />
      </div>
      <button type="submit" disabled={busy}
        className="bg-ink hover:bg-ink-soft rounded-full py-3 font-semibold text-white disabled:opacity-60 sm:col-span-2">
        {busy ? 'Saving…' : initial ? 'Save changes' : 'Create event'}
      </button>
    </form>
  );
}
