/** A dismissible success message, announced politely to screen readers. */
export function StatusBanner({ message, onDismiss }: { message: string | null; onDismiss: () => void }) {
  if (!message) return null;
  return (
    <div role="status" className="bg-sports/10 text-ink mt-6 flex items-start justify-between gap-4 rounded-2xl px-5 py-4">
      <p>
        <span className="bg-sports mr-2 inline-block size-2 rounded-full align-middle" aria-hidden />
        {message}
      </p>
      <button type="button" onClick={onDismiss} className="text-muted hover:text-ink text-sm font-medium">
        Dismiss
      </button>
    </div>
  );
}
