import type { Category } from '../api/types';
import { categoryLabel } from '../lib/format';

/** Background class for each category; kept as literals so Tailwind can see them. */
export const CATEGORY_BG: Record<Category, string> = {
  CONCERT: 'bg-concert',
  CONFERENCE: 'bg-conference',
  SPORTS: 'bg-sports',
  THEATRE: 'bg-theatre',
};

export const CATEGORY_TEXT: Record<Category, string> = {
  CONCERT: 'text-concert',
  CONFERENCE: 'text-conference',
  SPORTS: 'text-sports',
  THEATRE: 'text-theatre',
};

export function CategoryBadge({ category }: { category: Category }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-medium ${CATEGORY_TEXT[category]}`}>
      <span className={`size-2 rounded-full ${CATEGORY_BG[category]}`} aria-hidden />
      {categoryLabel(category)}
    </span>
  );
}
