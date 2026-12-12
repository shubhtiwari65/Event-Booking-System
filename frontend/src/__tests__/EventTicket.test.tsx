import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventTicket } from '../components/EventTicket';
import { inDays, makeEvent } from './fixtures';

describe('<EventTicket />', () => {
  it('shows the event details', () => {
    render(<EventTicket event={makeEvent({ seatsAvailable: 7 })} onBook={() => {}} />);
    expect(screen.getByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(screen.getByText('Phoenix Arena')).toBeInTheDocument();
    expect(screen.getByText(/1,500/)).toBeInTheDocument();
    expect(screen.getByText(/7 seats left/i)).toBeInTheDocument();
  });

  it('calls onBook with the event when "Book" is pressed', async () => {
    const onBook = vi.fn();
    const event = makeEvent();
    render(<EventTicket event={event} onBook={onBook} />);
    await userEvent.click(screen.getByRole('button', { name: /book/i }));
    expect(onBook).toHaveBeenCalledWith(event);
  });

  it('disables "Book" when the event is sold out', () => {
    render(<EventTicket event={makeEvent({ seatsAvailable: 0 })} onBook={() => {}} />);
    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
  });

  it('disables "Book" when the event has already started', () => {
    render(<EventTicket event={makeEvent({ startsAt: inDays(-1) })} onBook={() => {}} />);
    expect(screen.getByRole('button', { name: /started/i })).toBeDisabled();
  });
});
