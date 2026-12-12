import type { EventItem } from '../api/types';
import { bookingAvailability } from '../lib/eventStatus';
import { formatPrice, stubDate } from '../lib/format';
import { CATEGORY_BG, CategoryBadge } from './CategoryBadge';

interface Props {
  event: EventItem;
  onBook: (event: EventItem) => void;
}

/**
 * An event drawn as a physical ticket: a coloured date stub, a perforated
 * edge, and the event body with price, seats and the Book button.
 */
export function EventTicket({ event, onBook }: Props) {
  const date = stubDate(event.startsAt);
  const availability = bookingAvailability(event);
  const fewLeft = availability.bookable && event.seatsAvailable <= 20;

  return (
    <article
      className={`flex min-h-44 overflow-hidden rounded-2xl bg-white shadow-[0_1px_0_var(--color-line),0_8px_24px_-12px_rgb(29_36_69/0.25)] ${
        availability.bookable ? '' : 'opacity-75'
      }`}
    >
      <div
        className={`${CATEGORY_BG[event.category]} flex w-24 shrink-0 flex-col items-center justify-center px-2 text-center text-white sm:w-28`}
      >
        <span className="text-sm font-medium">{date.month}</span>
        <span className="font-display text-5xl leading-none font-bold tabular-nums">{date.day}</span>
        <span className="mt-2 text-xs">{date.weekday}</span>
        <span className="text-xs">{date.time}</span>
      </div>

      <div className="perforation w-3 shrink-0 bg-white" aria-hidden />

      <div className="ticket-notch relative flex min-w-0 flex-1 flex-col gap-3 p-4 sm:p-5">
        <div className="min-w-0">
          <CategoryBadge category={event.category} />
          <h3 className="font-display mt-1 text-xl leading-tight font-semibold text-balance">{event.name}</h3>
          <p className="text-muted mt-1 truncate text-sm">{event.venue}</p>
        </div>

        <div className="mt-auto flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-display text-lg font-semibold tabular-nums">{formatPrice(event.price)}</p>
            <p className={`text-sm ${fewLeft ? 'text-concert font-medium' : 'text-muted'}`}>
              {availability.bookable
                ? `${event.seatsAvailable} seats left`
                : availability.reason === 'Sold out'
                  ? 'No seats left'
                  : 'Booking closed'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onBook(event)}
            disabled={!availability.bookable}
            className="bg-marigold hover:bg-marigold-deep text-ink disabled:bg-line disabled:text-muted rounded-full px-5 py-2 font-semibold transition-colors disabled:cursor-not-allowed"
          >
            {availability.bookable ? 'Book' : availability.reason}
          </button>
        </div>
      </div>
    </article>
  );
}
