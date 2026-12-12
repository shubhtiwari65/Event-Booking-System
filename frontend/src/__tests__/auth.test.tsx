import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '../api/client';
import { api } from '../api/endpoints';
import { AdminRoute, ProtectedRoute } from '../components/ProtectedRoute';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { adminUser, regularUser, renderAt, signIn } from './renderApp';

vi.mock('../api/endpoints', () => ({ api: { login: vi.fn(), register: vi.fn() } }));

beforeEach(() => {
  vi.mocked(api.login).mockReset();
  vi.mocked(api.register).mockReset();
});

describe('LoginPage', () => {
  it('logs in, stores the session and goes to the events page', async () => {
    vi.mocked(api.login).mockResolvedValue({ token: 'jwt-123', user: regularUser });
    renderAt('/login-form', <LoginPage />);

    await userEvent.type(screen.getByLabelText(/email/i), 'asha@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), 'secret123');
    await userEvent.click(screen.getByRole('button', { name: /log in/i }));

    expect(api.login).toHaveBeenCalledWith({ email: 'asha@example.com', password: 'secret123' });
    expect(await screen.findByText('Home page')).toBeInTheDocument();
    expect(localStorage.getItem('stubly.token')).toBe('jwt-123');
  });

  it('shows the server message when credentials are wrong', async () => {
    vi.mocked(api.login).mockImplementation(async () => {
      throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    });
    renderAt('/login-form', <LoginPage />);

    await userEvent.type(screen.getByLabelText(/email/i), 'asha@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), 'nope');
    await userEvent.click(screen.getByRole('button', { name: /log in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(localStorage.getItem('stubly.token')).toBeNull();
  });
});

describe('RegisterPage', () => {
  it('creates an account and signs the user in', async () => {
    vi.mocked(api.register).mockResolvedValue({ token: 'jwt-new', user: regularUser });
    renderAt('/register', <RegisterPage />);

    await userEvent.type(screen.getByLabelText(/name/i), 'Asha');
    await userEvent.type(screen.getByLabelText(/email/i), 'asha@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), 'secret123');
    await userEvent.click(screen.getByRole('button', { name: /create account/i }));

    expect(api.register).toHaveBeenCalledWith({ name: 'Asha', email: 'asha@example.com', password: 'secret123' });
    expect(await screen.findByText('Home page')).toBeInTheDocument();
  });

  it('checks password length before calling the API', async () => {
    renderAt('/register', <RegisterPage />);
    await userEvent.type(screen.getByLabelText(/name/i), 'Asha');
    await userEvent.type(screen.getByLabelText(/email/i), 'asha@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), 'short');
    await userEvent.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/at least 8 characters/i);
    expect(api.register).not.toHaveBeenCalled();
  });
});

describe('route guards', () => {
  it('sends visitors who are not logged in to the login page', () => {
    renderAt('/private', <ProtectedRoute><p>Secret</p></ProtectedRoute>);
    expect(screen.getByText('Login page')).toBeInTheDocument();
  });

  it('shows protected pages to logged-in users', () => {
    signIn(regularUser);
    renderAt('/private', <ProtectedRoute><p>Secret</p></ProtectedRoute>);
    expect(screen.getByText('Secret')).toBeInTheDocument();
  });

  it('keeps regular users out of admin pages', () => {
    signIn(regularUser);
    renderAt('/admin', <AdminRoute><p>Admin tools</p></AdminRoute>);
    expect(screen.getByText('Home page')).toBeInTheDocument();
  });

  it('lets admins into admin pages', () => {
    signIn(adminUser);
    renderAt('/admin', <AdminRoute><p>Admin tools</p></AdminRoute>);
    expect(screen.getByText('Admin tools')).toBeInTheDocument();
  });
});
