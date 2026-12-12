import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { api } from '../api/endpoints';
import { AuthLayout } from '../components/AuthLayout';
import { Field, FormError } from '../components/Field';
import { useAuth } from '../context/AuthContext';

export function RegisterPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Mirror the API rules so obvious mistakes are caught without a round trip.
    if (!form.name.trim()) return setError('Enter your name.');
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return setError('Enter a valid email address.');
    if (form.password.length < 8) return setError('Password must be at least 8 characters.');

    setBusy(true);
    setError(null);
    try {
      signIn(await api.register({ ...form, name: form.name.trim(), email: form.email.trim() }));
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Registration failed. Try again.');
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Create an account" subtitle="Book tickets and keep track of them in one place.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field id="name" label="Name" autoComplete="name" value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <Field id="email" label="Email" type="email" autoComplete="email" value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <Field id="password" label="Password" type="password" autoComplete="new-password" hint="At least 8 characters"
          value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <FormError message={error} />
        <button type="submit" disabled={busy}
          className="bg-ink hover:bg-ink-soft w-full rounded-full py-3 font-semibold text-white disabled:opacity-60">
          {busy ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p className="text-muted mt-6 text-sm">
        Already have an account?{' '}
        <Link to="/login" className="text-ink font-semibold underline underline-offset-4">
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}
