import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api } from '../api/endpoints';
import { AdminEventsPage } from '../pages/AdminEventsPage';
import { EventsPage } from '../pages/EventsPage';
import { MyBookingsPage } from '../pages/MyBookingsPage';
import { inDays, makeBooking, makeEvent } from './fixtures';
import { adminUser, regularUser, renderAt, signIn } from './renderApp';

vi.mock('../api/endpoints', () => ({
  api: {
    listEvents: vi.fn(),
    bookTickets: vi.fn(),
    myBookings: vi.fn(),
    cancelBooking: vi.fn(),
    createEvent: vi.fn(),
    updateEvent: vi.fn(),
    deleteEvent: vi.fn(),
    addSeats: vi.fn(),
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(window, 'confirm').mockReturnValue(true);
});

describe('EventsPage', () => {
  beforeEach(() => signIn(regularUser));

  it('lists upcoming events as tickets', async () => {
    vi.mocked(api.listEvents).mockResolvedValue([makeEvent(), makeEvent({ id: 'e2', name: 'DevConf', category: 'CONFERENCE' })]);
    renderAt('/events', <EventsPage />);
    expect(await screen.findByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'DevConf' })).toBeInTheDocument();
  });

  it('searches with the chosen filters', async () => {
    vi.mocked(api.listEvents).mockResolvedValue([]);
    renderAt('/events', <EventsPage />);
    await screen.findByText(/no events match/i);

    await userEvent.type(screen.getByLabelText(/search by name/i), 'jazz');
    await userEvent.selectOptions(screen.getByLabelText(/category/i), 'CONCERT');
    await userEvent.click(screen.getByRole('button', { name: /venue, dates and price/i }));
    await userEvent.type(screen.getByLabelText(/max price/i), '2000');
    await userEvent.click(screen.getByRole('button', { name: /^search$/i }));

    await waitFor(() =>
      expect(api.listEvents).toHaveBeenLastCalledWith(expect.objectContaining({ name: 'jazz', category: 'CONCERT', maxPrice: '2000' })),
    );
  });

  it('books tickets and confirms success', async () => {
    vi.mocked(api.listEvents).mockResolvedValue([makeEvent({ seatsAvailable: 5 })]);
    vi.mocked(api.bookTickets).mockResolvedValue({} as never);
    renderAt('/events', <EventsPage />);

    await userEvent.click(await screen.findByRole('button', { name: 'Book' }));
    const dialog = screen.getByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: /add a ticket/i }));
    await userEvent.click(within(dialog).getByRole('button', { name: /confirm booking/i }));

    expect(api.bookTickets).toHaveBeenCalledWith('evt-1', 2);
    expect(await screen.findByRole('status')).toHaveTextContent(/booked 2 tickets for rock night/i);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('MyBookingsPage', () => {
  beforeEach(() => signIn(regularUser));

  it('shows Cancel only on bookings that can still be cancelled', async () => {
    vi.mocked(api.myBookings).mockResolvedValue([
      makeBooking({ id: 'b1', event: { ...makeBooking().event, name: 'Upcoming Show' } }),
      makeBooking({ id: 'b2', status: 'CANCELLED', canCancel: false, event: { ...makeBooking().event, name: 'Cancelled Show' } }),
      makeBooking({ id: 'b3', canCancel: false, event: { ...makeBooking().event, name: 'Past Show', startsAt: inDays(-2) } }),
    ]);
    renderAt('/bookings', <MyBookingsPage />);

    const upcoming = (await screen.findByText('Upcoming Show')).closest('li')!;
    expect(within(upcoming).getByRole('button', { name: /cancel/i })).toBeInTheDocument();
    expect(within(screen.getByText('Cancelled Show').closest('li')!).queryByRole('button')).not.toBeInTheDocument();
    expect(within(screen.getByText('Past Show').closest('li')!).queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByText('Cancelled')).toBeInTheDocument();
  });

  it('cancels a booking after confirmation', async () => {
    vi.mocked(api.myBookings).mockResolvedValue([makeBooking()]);
    vi.mocked(api.cancelBooking).mockResolvedValue({} as never);
    renderAt('/bookings', <MyBookingsPage />);

    await userEvent.click(await screen.findByRole('button', { name: /cancel/i }));

    expect(window.confirm).toHaveBeenCalled();
    expect(api.cancelBooking).toHaveBeenCalledWith('bkg-1');
  });

  it('invites users with no bookings to browse events', async () => {
    vi.mocked(api.myBookings).mockResolvedValue([]);
    renderAt('/bookings', <MyBookingsPage />);
    expect(await screen.findByRole('link', { name: /browse events/i })).toBeInTheDocument();
  });
});

describe('AdminEventsPage', () => {
  beforeEach(() => {
    signIn(adminUser);
    vi.mocked(api.listEvents).mockResolvedValue([makeEvent()]);
  });

  it('creates an event from the form', async () => {
    vi.mocked(api.createEvent).mockResolvedValue(makeEvent());
    renderAt('/admin', <AdminEventsPage />);

    await userEvent.click(await screen.findByRole('button', { name: /new event/i }));
    const dialog = screen.getByRole('dialog');
    await userEvent.type(within(dialog).getByLabelText(/event code/i), 'JAZZ-27');
    await userEvent.type(within(dialog).getByLabelText(/^name/i), 'Jazz Night');
    await userEvent.type(within(dialog).getByLabelText(/venue/i), 'NCPA');
    await userEvent.selectOptions(within(dialog).getByLabelText(/category/i), 'THEATRE');
    await userEvent.type(within(dialog).getByLabelText(/date and time/i), '2030-05-01T19:30');
    await userEvent.type(within(dialog).getByLabelText(/ticket price/i), '999.5');
    await userEvent.type(within(dialog).getByLabelText(/seats/i), '150');
    await userEvent.click(within(dialog).getByRole('button', { name: /create event/i }));

    expect(api.createEvent).toHaveBeenCalledWith({
      code: 'JAZZ-27',
      name: 'Jazz Night',
      venue: 'NCPA',
      category: 'THEATRE',
      startsAt: new Date('2030-05-01T19:30').toISOString(),
      price: 999.5,
      seatsAvailable: 150,
    });
  });

  it('deletes an event after confirmation', async () => {
    vi.mocked(api.deleteEvent).mockResolvedValue(undefined);
    renderAt('/admin', <AdminEventsPage />);
    await userEvent.click(await screen.findByRole('button', { name: /delete rock night/i }));
    expect(api.deleteEvent).toHaveBeenCalledWith('evt-1');
  });

  it('adds seats to an event', async () => {
    vi.mocked(api.addSeats).mockResolvedValue(makeEvent());
    renderAt('/admin', <AdminEventsPage />);
    await userEvent.click(await screen.findByRole('button', { name: /add seats to rock night/i }));
    const dialog = screen.getByRole('dialog');
    await userEvent.type(within(dialog).getByLabelText(/seats to add/i), '50');
    await userEvent.click(within(dialog).getByRole('button', { name: /add seats/i }));
    expect(api.addSeats).toHaveBeenCalledWith('evt-1', 50);
  });

  it('shows API errors such as a duplicate code inside the form', async () => {
    const { ApiError } = await import('../api/client');
    vi.mocked(api.updateEvent).mockRejectedValue(new ApiError(409, 'DUPLICATE_EVENT_CODE', 'An event with code "X" already exists'));
    renderAt('/admin', <AdminEventsPage />);
    await userEvent.click(await screen.findByRole('button', { name: /edit rock night/i }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /save changes/i }));
    expect(await within(screen.getByRole('dialog')).findByRole('alert')).toHaveTextContent(/already exists/);
  });
});
