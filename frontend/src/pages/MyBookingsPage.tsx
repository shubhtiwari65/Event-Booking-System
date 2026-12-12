import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiError } from '../api/client';
import { api } from '../api/endpoints';
import type { MyBooking } from '../api/types';
import { CATEGORY_BG } from '../components/CategoryBadge';
import { StatusBanner } from '../components/StatusBanner';
import { hasStarted } from '../lib/eventStatus';
import { formatDateTime, formatPrice } from '../lib/format';

/** Status pill shown on each booking. */
function statusOf(b: MyBooking) {
  if (b.status === 'CANCELLED') return { label: 'Cancelled', className: 'bg-line text-muted' };
  if (hasStarted(b.event.startsAt)) return { label: 'Event started', className: 'bg-ink/10 text-ink-soft' };
  return { label: 'Confirmed', className: 'bg-sports/15 text-sports' };
}

export function MyBookingsPage() {
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const bookings = useQuery({ queryKey: ['bookings'], queryFn: api.myBookings });

  const cancel = useMutation({
    mutationFn: (b: MyBooking) => api.cancelBooking(b.id),
    onSuccess: (_d, b) => {
      setNotice(`Cancelled your booking for ${b.event.name}. ${b.tickets} ${b.tickets === 1 ? 'seat was' : 'seats were'} released.`);
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Cancellation failed. Try again.'),
  });

  const onCancel = (b: MyBooking) => {
    setError(null);
    setNotice(null);
    if (window.confirm(`Cancel ${b.tickets} ${b.tickets === 1 ? 'ticket' : 'tickets'} for ${b.event.name}?`)) cancel.mutate(b);
  };

  return (
    <>
      <h1 className="font-display text-5xl font-bold">My bookings</h1>
      <p className="text-muted mt-2">You can cancel a booking any time before its event starts.</p>

      <StatusBanner message={notice} onDismiss={() => setNotice(null)} />
      {error && (
        <p role="alert" className="bg-concert/10 text-concert mt-6 rounded-2xl px-5 py-4">
          {error}
        </p>
      )}

      <section className="mt-8" aria-label="Bookings">
        {bookings.isPending && <p className="text-muted">Loading bookings…</p>}
        {bookings.isError && <p role="alert" className="text-concert">Couldn't load bookings: {bookings.error.message}</p>}
        {bookings.data?.length === 0 && (
          <div className="border-line rounded-3xl border-2 border-dashed p-10 text-center">
            <p className="font-display text-xl font-semibold">No bookings yet</p>
            <p className="text-muted mt-1 mb-5">Tickets you book will appear here.</p>
            <Link to="/" className="bg-marigold hover:bg-marigold-deep inline-block rounded-full px-5 py-2 font-semibold">
              Browse events
            </Link>
          </div>
        )}
        {!!bookings.data?.length && (
          <ul className="space-y-3">
            {bookings.data.map((b) => {
              const status = statusOf(b);
              return (
                <li
                  key={b.id}
                  className={`flex flex-col gap-4 overflow-hidden rounded-2xl bg-white p-5 shadow-[0_1px_0_var(--color-line)] sm:flex-row sm:items-center ${
                    b.status === 'CANCELLED' ? 'opacity-70' : ''
                  }`}
                >
                  <span className={`${CATEGORY_BG[b.event.category]} hidden w-1.5 self-stretch rounded-full sm:block`} aria-hidden />
                  <div className="min-w-0 flex-1">
                    <h2 className={`font-display text-xl font-semibold ${b.status === 'CANCELLED' ? 'line-through decoration-2' : ''}`}>
                      {b.event.name}
                    </h2>
                    <p className="text-muted text-sm">
                      {formatDateTime(b.event.startsAt)}, {b.event.venue}
                    </p>
                    <p className="text-muted mt-1 text-xs">Booked {formatDateTime(b.bookedAt)}</p>
                  </div>
                  <div className="sm:text-right">
                    <p className="font-display text-lg font-semibold tabular-nums">{formatPrice(b.totalPrice)}</p>
                    <p className="text-muted text-sm tabular-nums">
                      {b.tickets} × {formatPrice(b.unitPrice)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 sm:w-48 sm:justify-end">
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${status.className}`}>{status.label}</span>
                    {b.canCancel && (
                      <button
                        type="button"
                        onClick={() => onCancel(b)}
                        disabled={cancel.isPending}
                        className="border-concert/40 text-concert hover:bg-concert/10 rounded-full border px-4 py-1.5 text-sm font-semibold disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
