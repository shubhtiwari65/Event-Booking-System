import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { api } from '../api/endpoints';
import { AuthLayout } from '../components/AuthLayout';
import { Field, FormError } from '../components/Field';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      signIn(await api.login(form));
      navigate((location.state as { from?: string } | null)?.from ?? '/', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Login failed. Try again.');
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Log in" subtitle="See what's on and manage your bookings.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field id="email" label="Email" type="email" autoComplete="email" required value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <Field id="password" label="Password" type="password" autoComplete="current-password" required value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <FormError message={error} />
        <button type="submit" disabled={busy}
          className="bg-ink hover:bg-ink-soft w-full rounded-full py-3 font-semibold text-white disabled:opacity-60">
          {busy ? 'Logging in…' : 'Log in'}
        </button>
      </form>
      <p className="text-muted mt-6 text-sm">
        New here?{' '}
        <Link to="/register" className="text-ink font-semibold underline underline-offset-4">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}
