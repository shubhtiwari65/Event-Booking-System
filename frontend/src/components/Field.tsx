import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react';

const control =
  'border-line focus:border-ink w-full rounded-xl border bg-white px-3.5 py-2.5 outline-none transition-colors placeholder:text-muted/70';

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  id: string;
  hint?: ReactNode;
}

/** A labelled text input. */
export function Field({ label, id, hint, className = '', ...input }: FieldProps) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <input id={id} className={control} {...input} />
      {hint && <p className="text-muted mt-1 text-xs">{hint}</p>}
    </div>
  );
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  id: string;
}

/** A labelled select. */
export function SelectField({ label, id, className = '', children, ...select }: SelectProps) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <select id={id} className={control} {...select}>
        {children}
      </select>
    </div>
  );
}

/** Inline error box used by forms. */
export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="bg-concert/10 text-concert rounded-xl px-4 py-3 text-sm">
      {message}
    </p>
  );
}
