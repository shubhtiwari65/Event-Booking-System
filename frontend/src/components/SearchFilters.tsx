import { useState } from 'react';
import { CATEGORIES, type EventFilters } from '../api/types';
import { categoryLabel } from '../lib/format';
import { Field, SelectField } from './Field';

const EMPTY: EventFilters = { name: '', venue: '', category: '', from: '', to: '', minPrice: '', maxPrice: '' };

/** Search and filter form. Filters are applied when the user presses Search. */
export function SearchFilters({ onSearch }: { onSearch: (filters: EventFilters) => void }) {
  const [filters, setFilters] = useState<EventFilters>(EMPTY);
  const [showMore, setShowMore] = useState(false);
  const set = (key: keyof EventFilters) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setFilters({ ...filters, [key]: e.target.value });

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        onSearch(filters);
      }}
      className="rounded-3xl bg-white p-4 shadow-[0_1px_0_var(--color-line)] sm:p-5"
    >
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr_auto]">
        <Field id="f-name" label="Search by name" placeholder="Band, team, play or talk" value={filters.name} onChange={set('name')} />
        <SelectField id="f-category" label="Category" value={filters.category} onChange={set('category')}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {categoryLabel(c)}
            </option>
          ))}
        </SelectField>
        <div className="flex items-end gap-2">
          <button type="submit" className="bg-ink hover:bg-ink-soft rounded-xl px-6 py-2.5 font-semibold text-white">
            Search
          </button>
          <button
            type="button"
            onClick={() => {
              setFilters(EMPTY);
              onSearch(EMPTY);
            }}
            className="text-ink-soft hover:bg-line/60 rounded-xl px-3 py-2.5 font-medium"
          >
            Reset
          </button>
        </div>
      </div>

      <button
        type="button"
        aria-expanded={showMore}
        aria-controls="more-filters"
        onClick={() => setShowMore(!showMore)}
        className="text-ink-soft mt-3 text-sm font-medium underline-offset-4 hover:underline"
      >
        {showMore ? 'Fewer filters' : 'Venue, dates and price'}
      </button>

      <div id="more-filters" hidden={!showMore} className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Field id="f-venue" label="Venue" placeholder="City or hall" value={filters.venue} onChange={set('venue')} />
        <Field id="f-from" label="From date" type="date" value={filters.from} onChange={set('from')} />
        <Field id="f-to" label="To date" type="date" value={filters.to} onChange={set('to')} />
        <Field id="f-min" label="Min price (₹)" type="number" min={0} value={filters.minPrice} onChange={set('minPrice')} />
        <Field id="f-max" label="Max price (₹)" type="number" min={0} value={filters.maxPrice} onChange={set('maxPrice')} />
      </div>
    </form>
  );
}
