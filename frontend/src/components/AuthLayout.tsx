import type { ReactNode } from 'react';
import type { Category } from '../api/types';
import { categoryLabel } from '../lib/format';
import { CATEGORY_BG } from './CategoryBadge';
import { Logo } from './Logo';

const STACK: { category: Category; rotate: string }[] = [
  { category: 'CONCERT', rotate: '-rotate-6' },
  { category: 'SPORTS', rotate: 'rotate-3' },
  { category: 'THEATRE', rotate: '-rotate-2' },
  { category: 'CONFERENCE', rotate: 'rotate-6' },
];

/** Two-column frame for the login and register pages. */
export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <aside className="bg-ink relative hidden overflow-hidden p-12 text-white lg:flex lg:flex-col">
        <Logo inverted />
        <div className="my-auto">
          <p className="font-display max-w-md text-5xl leading-[1.05] font-bold text-balance">
            Concerts, conferences, matches and plays. Pick a seat and keep the stub.
          </p>
          <div className="mt-14 flex -space-x-6" aria-hidden>
            {STACK.map(({ category, rotate }) => (
              <div key={category} className={`${rotate} flex h-32 w-24 flex-col justify-between rounded-xl bg-white p-2 shadow-xl`}>
                <div className={`${CATEGORY_BG[category]} h-14 rounded-lg`} />
                <span className="text-ink text-xs font-semibold">{categoryLabel(category)}</span>
              </div>
            ))}
          </div>
        </div>
      </aside>

      <main className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-sm">
          <div className="mb-10 lg:hidden">
            <Logo />
          </div>
          <h1 className="font-display text-4xl font-bold">{title}</h1>
          <p className="text-muted mt-2 mb-8">{subtitle}</p>
          {children}
        </div>
      </main>
    </div>
  );
}
