import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { User } from '../api/types';
import { AuthProvider } from '../context/AuthContext';

export const regularUser: User = { id: 'usr-1', name: 'Asha', email: 'asha@example.com', role: 'USER' };
export const adminUser: User = { id: 'adm-1', name: 'Admin', email: 'admin@example.com', role: 'ADMIN' };

/** Logs a user in by seeding the same storage the AuthProvider reads on start-up. */
export function signIn(user: User) {
  localStorage.setItem('stubly.token', 'test-token');
  localStorage.setItem('stubly.user', JSON.stringify(user));
}

/**
 * Renders `element` at `path` inside every provider the app uses.
 * Extra routes let tests assert on redirects.
 */
export function renderAt(path: string, element: ReactElement, routePath = path) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <AuthProvider>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path={routePath} element={element} />
            <Route path="/" element={<p>Home page</p>} />
            <Route path="/login" element={<p>Login page</p>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
}
