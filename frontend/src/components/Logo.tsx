/** Wordmark: a small ticket glyph followed by the product name. */
export function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <span className={`font-display inline-flex items-center gap-2 text-2xl font-bold ${inverted ? 'text-white' : 'text-ink'}`}>
      <svg viewBox="0 0 32 32" className="size-7" aria-hidden>
        <path
          fill="#F2B705"
          d="M4 8a2 2 0 0 1 2-2h20a2 2 0 0 1 2 2v4a4 4 0 0 0 0 8v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-4a4 4 0 0 0 0-8z"
        />
        <path stroke={inverted ? '#ffffff' : '#1D2445'} strokeWidth="2" strokeDasharray="2 2" d="M12 7v18" />
      </svg>
      Stubly
    </span>
  );
}
