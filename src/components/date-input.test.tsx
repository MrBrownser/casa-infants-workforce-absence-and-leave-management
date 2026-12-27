import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DateInput } from './date-input';

const onBlur = vi.fn();

function Harness({ initial = '' }: Readonly<{ initial?: string }>) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <label htmlFor="d">Primer dia</label>
      <DateInput id="d" label="Primer dia" value={value} onChange={setValue} onBlur={onBlur} min="2027-01-01" max="2028-01-31" openOn="2027-08-01" />
    </>
  );
}

const field = () => screen.getByLabelText('Primer dia', { selector: 'input' });
const openCalendar = () => userEvent.click(screen.getByRole('button', { name: 'Primer dia: obre el calendari' }));

afterEach(() => {
  onBlur.mockClear();
  vi.unstubAllGlobals();
});

describe('DateInput', () => {
  it('writes dd/mm/aaaa while typing digits', async () => {
    render(<Harness />);
    expect(field()).toHaveAttribute('placeholder', 'dd/mm/aaaa');
    await userEvent.type(field(), '01072027');
    expect(field()).toHaveValue('01/07/2027');
    expect(screen.queryByRole('grid')).not.toBeInTheDocument();
  });

  it('picks a day from the calendar, closes it and reports the blur once', async () => {
    render(<Harness />);
    await openCalendar();
    expect(await screen.findByRole('grid', { name: 'agost 2027' })).toBeInTheDocument();
    expect(onBlur).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: /^dilluns, 9 d.agost/ }));
    expect(field()).toHaveValue('09/08/2027');
    await waitFor(() => expect(screen.queryByRole('grid')).not.toBeInTheDocument());
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it('changes month and year within the limits', async () => {
    render(<Harness initial="31/12/2027" />);
    await openCalendar();
    await screen.findByRole('grid', { name: 'desembre 2027' });
    await userEvent.click(screen.getByRole('button', { name: 'Mes següent' }));
    expect(screen.getByRole('grid', { name: 'gener 2028' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mes següent' })).toBeDisabled();
    expect(within(screen.getByLabelText('Mes')).getAllByRole('option')).toHaveLength(1);
    await userEvent.selectOptions(screen.getByLabelText('Any'), '2027');
    await userEvent.selectOptions(screen.getByLabelText('Mes'), 'febrer');
    expect(screen.getByRole('grid', { name: 'febrer 2027' })).toBeInTheDocument();
  });

  it('works with the keyboard', async () => {
    render(<Harness initial="30/08/2027" />);
    await openCalendar();
    await waitFor(() => expect(screen.getByRole('button', { name: /^dilluns, 30 / })).toHaveFocus());
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('grid', { name: 'setembre 2027' })).toBeInTheDocument();
    await userEvent.keyboard('{ArrowRight}{Enter}');
    expect(field()).toHaveValue('07/09/2027');
  });

  it('opens the calendar from the whole field on touch screens, without the keyboard', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} }));
    render(<Harness />);
    expect(field()).toHaveAttribute('inputmode', 'none');
    await userEvent.click(field());
    expect(await screen.findByRole('grid')).toBeInTheDocument();
  });

  it('names the public holidays of the month, on hover too, and lets her pick one', async () => {
    render(<Harness initial="10/05/2027" />);
    await openCalendar();
    const holidays = await screen.findByRole('list', { name: 'Festius del mes' });
    expect(within(holidays).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['1 Festa del Treball', '17 Segona Pasqua']);
    const day = screen.getByRole('button', { name: /^dilluns, 17 .*, festiu: Segona Pasqua$/ });
    await userEvent.hover(day);
    await waitFor(() => expect(screen.getAllByText('Segona Pasqua', { exact: true }).some((node) => !holidays.contains(node))).toBe(true));
    await userEvent.click(day);
    expect(field()).toHaveValue('17/05/2027');
  });

  it('shows no list in a month without holidays', async () => {
    render(<Harness initial="10/02/2027" />);
    await openCalendar();
    await screen.findByRole('grid', { name: 'febrer 2027' });
    expect(screen.queryByRole('list', { name: 'Festius del mes' })).not.toBeInTheDocument();
  });
});
