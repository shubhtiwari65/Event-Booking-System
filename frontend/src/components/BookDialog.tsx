import { useState } from 'react';
import { ApiError } from '../api/client';
import type { EventItem } from '../api/types';
import { formatDateTime, formatPrice } from '../lib/format';
import { Modal } from './Modal';

interface Props {
  event: EventItem;
  onClose: () => void;
  /** Performs the booking; should throw an ApiError on failure. */
  onConfirm: (tickets: number) => Promise<void>;
}

/** Lets the user pick a ticket count (1..seats available) and confirm the booking. */
export function BookDialog({ event, onClose, onConfirm }: Props) {
  const [value, setValue] = useState('1');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const max = event.seatsAvailable;
  const tickets = Number(value);
  const valid = Number.isInteger(tickets) && tickets >= 1 && tickets <= max;
  const step = (delta: number) => setValue(String(Math.min(max, Math.max(1, (valid ? tickets : 1) + delta))));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    setSubmitting(true);
    setError(null);
    try {
      await onConfirm(tickets);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Booking failed. Try again.');
      setSubmitting(false);
    }
  };

  return (
    <Modal title={event.name} onClose={onClose}>
      <p className="text-muted -mt-2 mb-6 text-sm">
        {formatDateTime(event.startsAt)} at {event.venue}
      </p>

      <form onSubmit={submit} className="space-y-6">
        <div>
          <label htmlFor="tickets" className="mb-2 block font-medium">
            Tickets
          </label>
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Remove a ticket"
              onClick={() => step(-1)}
              disabled={!valid || tickets <= 1}
              className="border-line size-11 rounded-full border text-xl disabled:opacity-40"
            >
              −
            </button>
            <input
              id="tickets"
              type="number"
              inputMode="numeric"
              min={1}
              max={max}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              aria-describedby="tickets-help"
              aria-invalid={!valid}
              className="border-line focus:border-ink font-display w-20 rounded-xl border px-3 py-2 text-center text-2xl font-semibold tabular-nums outline-none"
            />
            <button
              type="button"
              aria-label="Add a ticket"
              onClick={() => step(1)}
              disabled={valid && tickets >= max}
              className="border-line size-11 rounded-full border text-xl disabled:opacity-40"
            >
              +
            </button>
          </div>
          <p id="tickets-help" className={`mt-2 text-sm ${valid ? 'text-muted' : 'text-concert'}`}>
            {valid ? `${max} seats available` : `Choose between 1 and ${max} tickets.`}
          </p>
        </div>

        <div className="border-line flex items-baseline justify-between border-t border-dashed pt-4">
          <span className="text-muted">
            {valid ? tickets : '–'} × {formatPrice(event.price)}
          </span>
          <span data-testid="total" className="font-display text-2xl font-bold tabular-nums">
            {valid ? formatPrice(Math.round(event.price * 100 * tickets) / 100) : '–'}
          </span>
        </div>

        {error && (
          <p role="alert" className="bg-concert/10 text-concert rounded-xl px-4 py-3 text-sm">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={!valid || submitting}
          className="bg-ink hover:bg-ink-soft w-full rounded-full py-3 font-semibold text-white disabled:opacity-50"
        >
          {submitting ? 'Booking…' : 'Confirm booking'}
        </button>
      </form>
    </Modal>
  );
}
