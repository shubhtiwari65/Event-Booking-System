import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '../api/client';
import { BookDialog } from '../components/BookDialog';
import { makeEvent } from './fixtures';

const setup = (onConfirm = vi.fn().mockResolvedValue(undefined), seats = 5) => {
  const event = makeEvent({ price: 1000, seatsAvailable: seats });
  render(<BookDialog event={event} onClose={() => {}} onConfirm={onConfirm} />);
  return { onConfirm, input: screen.getByLabelText(/tickets/i) as HTMLInputElement };
};

describe('<BookDialog />', () => {
  it('starts at one ticket and shows the total', () => {
    const { input } = setup();
    expect(input.value).toBe('1');
    expect(screen.getByTestId('total')).toHaveTextContent('1,000');
  });

  it('updates the total as tickets increase', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: /add a ticket/i }));
    await userEvent.click(screen.getByRole('button', { name: /add a ticket/i }));
    expect(screen.getByTestId('total')).toHaveTextContent('3,000');
  });

  it('cannot go above the seats available or below one', async () => {
    setup(undefined, 2);
    const plus = screen.getByRole('button', { name: /add a ticket/i });
    const minus = screen.getByRole('button', { name: /remove a ticket/i });
    expect(minus).toBeDisabled();
    await userEvent.click(plus);
    expect(plus).toBeDisabled();
  });

  it('blocks typed values outside the allowed range', async () => {
    const { input, onConfirm } = setup(undefined, 3);
    await userEvent.clear(input);
    await userEvent.type(input, '9');
    expect(screen.getByRole('button', { name: /confirm booking/i })).toBeDisabled();
    expect(screen.getByText(/between 1 and 3/i)).toBeInTheDocument();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('confirms with the chosen ticket count', async () => {
    const { onConfirm } = setup();
    await userEvent.click(screen.getByRole('button', { name: /add a ticket/i }));
    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(onConfirm).toHaveBeenCalledWith(2);
  });

  it('shows the server error when booking fails', async () => {
    setup(vi.fn().mockRejectedValue(new ApiError(400, 'INSUFFICIENT_SEATS', 'Only 1 seat(s) available')));
    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Only 1 seat(s) available');
  });
});
