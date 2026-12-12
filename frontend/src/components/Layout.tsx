import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Logo } from './Logo';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
    isActive ? 'bg-ink text-white' : 'text-ink-soft hover:bg-line/60'
  }`;

/** App chrome for logged-in pages: top navigation and the routed page below it. */
export function Layout() {
  const { user, isAdmin, signOut } = useAuth();

  return (
    <div className="min-h-screen">
      <header className="border-line/80 sticky top-0 z-40 border-b bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
          <Link to="/" aria-label="Stubly home">
            <Logo />
          </Link>
          <nav className="order-3 -mx-1 flex w-full gap-1 overflow-x-auto sm:order-none sm:w-auto" aria-label="Main">
            <NavLink to="/" end className={linkClass}>
              Events
            </NavLink>
            <NavLink to="/bookings" className={linkClass}>
              My bookings
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin" className={linkClass}>
                Manage events
              </NavLink>
            )}
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="text-muted hidden sm:inline">
              {user?.name}
              {isAdmin && <span className="bg-marigold/25 text-ink ml-2 rounded-full px-2 py-0.5 text-xs font-semibold">Admin</span>}
            </span>
            <button type="button" onClick={signOut} className="text-ink-soft hover:text-ink font-medium underline-offset-4 hover:underline">
              Log out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <Outlet />
      </main>
    </div>
  );
}
