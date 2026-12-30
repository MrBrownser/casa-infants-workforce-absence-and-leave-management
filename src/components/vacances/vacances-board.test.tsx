import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';
import { addVacationAction, deleteVacationAction, updateVacationAction } from '@/app/(app)/[house]/vacances/actions';
import type { PersonRecord } from '@/lib/team';
import { buildVacationsView, type VacationPeriod } from '@/lib/vacations';
import { VacancesBoard } from './vacances-board';

vi.mock('next/navigation', () => ({ unstable_rethrow: vi.fn() }));
vi.mock('@/app/(app)/[house]/vacances/actions', () => ({ addVacationAction: vi.fn(), updateVacationAction: vi.fn(), deleteVacationAction: vi.fn() }));

const DAVID = '1c7a3b63-2d5f-4a8b-8b62-3e4f8d2f9ba1';
const CRISTINA = '0b6f2a52-1c4e-4f7a-9a51-2f3d7c1e8a90';
const V1 = '5d1f7c2e-8a3b-4c9d-9e0f-1a2b3c4d5e6f';
const V2 = '6e2a8d3f-9b4c-4d0e-8f1a-2b3c4d5e6f70';
const night = (id: string, fullName: string, seat: number): PersonRecord => ({ id, fullName, house: 'paulo-freire', postKey: 'en', seat, startedOn: null, active: true });
const accepted: VacationPeriod = { id: V1, personId: DAVID, year: 2027, startsOn: '2027-08-02', endsOn: '2027-08-15', status: 'accepted' };
const requested: VacationPeriod = { id: V2, personId: CRISTINA, year: 2027, startsOn: '2027-08-09', endsOn: '2027-08-22', status: 'requested' };
const view = buildVacationsView({
  house: 'paulo-freire',
  year: 2027,
  people: [night(DAVID, 'David Valls', 1), night(CRISTINA, 'Cristina Pascual', 2)],
  openings: new Map(),
  periods: [accepted, requested],
  absences: [{ id: 'a1', personId: DAVID, kind: 'permit', startsOn: '2027-05-10', endsOn: '2027-05-24' }],
  today: '2027-04-12',
});
const card = (name: string) => screen.getByRole('heading', { level: 3, name }).closest('li')!;

beforeEach(() => {
  vi.clearAllMocks();
  render(<VacancesBoard houseSlug="paulo-freire" houseName="Paulo Freire" years={[2027]} view={view} />);
});

it('shows the totals and the warning on both people, in words', () => {
  expect(screen.getByRole('heading', { level: 1, name: 'Vacances 2027' })).toBeInTheDocument();
  const summary = screen.getByRole('region', { name: 'Resum' });
  expect(summary).toHaveTextContent('1 petició');
  expect(summary).toHaveTextContent('La primera, del 09/08 al 15/08');
  expect(card('David Valls')).toHaveTextContent('Coincideix amb Cristina Pascual (Educadora de nit) del 09/08 al 15/08: aquests llocs no haurien de coincidir.');
  expect(card('Cristina Pascual')).toHaveTextContent('14 de 31 dies · en queden 17');
});

it('shows permits in the calendar, by kind only and without opening a form', () => {
  expect(screen.getByRole('img', { name: 'David Valls, permís del 10/05 al 24/05' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /permís/ })).toBeNull();
});

it('records a request that coincides with someone, and can undo it', async () => {
  vi.mocked(addVacationAction).mockResolvedValue({ ok: true, data: { id: 'new' } });
  vi.mocked(deleteVacationAction).mockResolvedValue({ ok: true, data: { removed: requested } });
  await userEvent.click(within(card('Cristina Pascual')).getByRole('button', { name: /Apunta una petició/ }));
  const dialog = await screen.findByRole('dialog');
  await userEvent.type(within(dialog).getByLabelText('Primer dia'), '02082027');
  await userEvent.click(within(dialog).getByRole('button', { name: '1 setmana' }));
  expect(within(dialog).getByLabelText('Últim dia')).toHaveValue('08/08/2027');
  expect(dialog).toHaveTextContent('no haurien de coincidir');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Apunta-la' }));
  expect(addVacationAction).toHaveBeenCalledWith('paulo-freire', {
    personId: CRISTINA, year: 2027, startsOn: '02/08/2027', endsOn: '08/08/2027', status: 'requested',
  });
  await userEvent.click(await screen.findByRole('button', { name: 'Desfés' }));
  expect(deleteVacationAction).toHaveBeenCalledWith('paulo-freire', { periodId: 'new' });
});

it('accepts from the list and undoes it with the previous status', async () => {
  vi.mocked(updateVacationAction).mockResolvedValue({ ok: true, data: { before: requested } });
  await userEvent.click(within(card('Cristina Pascual')).getByRole('button', { name: /^Accepta / }));
  const dates = { periodId: V2, startsOn: '09/08/2027', endsOn: '22/08/2027' };
  expect(updateVacationAction).toHaveBeenCalledWith('paulo-freire', { ...dates, status: 'accepted' });
  await userEvent.click(await screen.findByRole('button', { name: 'Desfés' }));
  expect(updateVacationAction).toHaveBeenLastCalledWith('paulo-freire', { ...dates, status: 'requested' });
});

it('keeps the dates of an accepted period fixed until it goes back to requested', async () => {
  vi.mocked(updateVacationAction).mockResolvedValue({ ok: true, data: { before: accepted } });
  await userEvent.click(screen.getByRole('button', { name: /^David Valls, del 02\/08 al 15\/08, 14 dies, acceptada/ }));
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByLabelText('Primer dia')).toBeDisabled();
  await userEvent.click(within(dialog).getByRole('button', { name: 'Torna-les a pendents' }));
  expect(updateVacationAction).toHaveBeenCalledWith('paulo-freire', { periodId: V1, startsOn: '02/08/2027', endsOn: '15/08/2027', status: 'requested' });
});

it('deletes and can restore the same period', async () => {
  vi.mocked(deleteVacationAction).mockResolvedValue({ ok: true, data: { removed: accepted } });
  vi.mocked(addVacationAction).mockResolvedValue({ ok: true, data: { id: 'again' } });
  await userEvent.click(screen.getByRole('button', { name: /^David Valls, del/ }));
  await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Esborra' }));
  await userEvent.click(await screen.findByRole('button', { name: 'Desfés' }));
  expect(addVacationAction).toHaveBeenCalledWith('paulo-freire', {
    personId: DAVID, year: 2027, startsOn: '02/08/2027', endsOn: '15/08/2027', status: 'accepted',
  });
});
