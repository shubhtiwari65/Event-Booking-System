import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '../api/endpoints';
import type { EventFilters, EventItem } from '../api/types';
import { BookDialog } from '../components/BookDialog';
import { EventTicket } from '../components/EventTicket';
import { SearchFilters } from '../components/SearchFilters';
import { StatusBanner } from '../components/StatusBanner';

/** Home page: upcoming events as tickets, with search and booking. */
export function EventsPage() {
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState<EventFilters>({});
  const [booking, setBooking] = useState<EventItem | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const events = useQuery({ queryKey: ['events', filters], queryFn: () => api.listEvents(filters) });

  const book = useMutation({
    mutationFn: ({ event, tickets }: { event: EventItem; tickets: number }) => api.bookTickets(event.id, tickets),
    onSuccess: (_data, { event, tickets }) => {
      setBooking(null);
      setNotice(`Booked ${tickets} ${tickets === 1 ? 'ticket' : 'tickets'} for ${event.name}. Find them in My bookings.`);
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
    },
  });

  return (
    <>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-5xl font-bold sm:text-6xl">What's on</h1>
          <p className="text-muted mt-2">
            {events.data ? `${events.data.length} ${events.data.length === 1 ? 'event' : 'events'}` : 'Upcoming events'}, soonest first.
          </p>
        </div>
      </header>

      <SearchFilters onSearch={(f) => { setNotice(null); setFilters(f); }} />

      <StatusBanner message={notice} onDismiss={() => setNotice(null)} />

      <section aria-label="Events" className="mt-8">
        {events.isPending && <p className="text-muted">Loading events…</p>}
        {events.isError && (
          <p role="alert" className="text-concert">
            Couldn't load events: {events.error.message}
          </p>
        )}
        {events.data?.length === 0 && (
          <div className="border-line rounded-3xl border-2 border-dashed p-10 text-center">
            <p className="font-display text-xl font-semibold">No events match these filters</p>
            <p className="text-muted mt-1">Try a wider date range or clear the search.</p>
          </div>
        )}
        {!!events.data?.length && (
          <ul className="grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-2">
            {events.data.map((event) => (
              <li key={event.id}>
                <EventTicket event={event} onBook={setBooking} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {booking && (
        <BookDialog
          event={booking}
          onClose={() => setBooking(null)}
          onConfirm={async (tickets) => {
            await book.mutateAsync({ event: booking, tickets });
          }}
        />
      )}
    </>
  );
}
