import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';
import { addAbsenceAction, deleteAbsenceAction, updateAbsenceAction } from '@/app/(app)/[house]/absencies/actions';
import { buildAbsencesView, type Absence } from '@/lib/absences';
import type { PersonRecord } from '@/lib/team';
import { AbsencesBoard } from './absences-board';

vi.mock('next/navigation', () => ({ unstable_rethrow: vi.fn() }));
vi.mock('@/app/(app)/[house]/absencies/actions', () => ({ addAbsenceAction: vi.fn(), updateAbsenceAction: vi.fn(), deleteAbsenceAction: vi.fn() }));

const ROGER = '0b6f2a52-1c4e-4f7a-9a51-2f3d7c1e8a90';
const POL = '1c7a3b63-2d5f-4a8b-8b62-3e4f8d2f9ba1';
const DAVID = '2d8b4c74-3e6a-4b9c-9c73-4f5a9e3a0cb2';
const WEDDING = '5d1f7c2e-8a3b-4c9d-9e0f-1a2b3c4d5e6f';
const SICK = '6e2a8d3f-9b4c-4d0e-8f1a-2b3c4d5e6f70';
const person = (id: string, fullName: string, postKey: string): PersonRecord => ({ id, fullName, house: 'paulo-freire', postKey, seat: 1, startedOn: null, active: true });
const wedding: Absence = {
  id: WEDDING, personId: ROGER, kind: 'permit', permitType: 'marriage', startsOn: '2027-05-10', endsOn: '2027-05-24', coverNotNeeded: false,
  covers: [{ personId: POL, name: null, label: 'Pol Jiménez', active: true, startsOn: '2027-05-10', endsOn: '2027-05-16' }],
};
const sick: Absence = {
  id: SICK, personId: DAVID, kind: 'sick', permitType: null, startsOn: '2027-04-05', endsOn: null, coverNotNeeded: false,
  covers: [{ personId: null, name: 'Júlia R.', label: 'Júlia R.', active: true, startsOn: '2027-04-05', endsOn: null }],
};
const weddingInput = {
  personId: ROGER, kind: 'permit', permitType: 'marriage', startsOn: '10/05/2027', endsOn: '24/05/2027', openEnded: false, coverNotNeeded: false,
  covers: [{ who: POL, name: '', startsOn: '10/05/2027', endsOn: '16/05/2027' }],
};

const board = (absences: Absence[]) => {
  const view = buildAbsencesView({
    house: 'paulo-freire',
    today: '2027-04-12',
    people: [person(ROGER, 'Roger Beltrán', 'et'), person(POL, 'Pol Jiménez', 'ct'), person(DAVID, 'David Valls', 'en')],
    absences,
    vacations: [],
    awayElsewhere: [],
    coveringElsewhere: [],
  });
  render(<AbsencesBoard houseSlug="paulo-freire" houseName="Paulo Freire" view={view} />);
};
const group = (name: string) => screen.getByRole('region', { name });
const openNew = async () => {
  await userEvent.click(screen.getByRole('button', { name: 'Apunta una absència' }));
  return within(await screen.findByRole('dialog'));
};

beforeEach(() => vi.clearAllMocks());

it('shows what is uncovered first, and each absence in its group', () => {
  board([wedding, sick]);
  expect(group('Falta decidir qui cobreix')).toHaveTextContent('Roger Beltrán · Educadora de tardesPermís: falta cobrir del 17/05 al 24/05 (8 dies)');
  expect(group('Ara són fora')).toHaveTextContent('BaixaDes del 05/04/2027encara no se sap quan torna');
  expect(group('Properament')).toHaveTextContent('Permís10/05/2027 – 24/05/202715 diesCasament o parella registrada');
  expect(screen.queryByRole('region', { name: 'Acabades' })).toBeNull();
});

it('asks again for cover when whoever covers falls sick', async () => {
  board([wedding, { ...sick, id: DAVID, personId: POL, startsOn: '2027-05-14', endsOn: '2027-05-16', coverNotNeeded: true, covers: [] }]);
  expect(group('Falta decidir qui cobreix')).toHaveTextContent('falta cobrir del 14/05 al 24/05 (11 dies)');
  await userEvent.click(within(group('Properament')).getByRole('button', { name: /Roger Beltrán/ }));
  const dialog = within(await screen.findByRole('dialog'));
  expect(dialog.getByText('També és fora: baixa del 14/05 al 16/05.')).toBeInTheDocument();
  expect(dialog.getByRole('button', { name: /falta cobrir del 14\/05 al 24\/05/i })).toBeInTheDocument();
});

it('hides the uncovered block when nothing is uncovered', () => {
  board([sick]);
  expect(screen.queryByRole('region', { name: 'Falta decidir qui cobreix' })).toBeNull();
});

it('records the wedding: proposes the last day, covers it and can be undone', async () => {
  vi.mocked(addAbsenceAction).mockResolvedValue({ ok: true, data: { id: 'new' } });
  vi.mocked(deleteAbsenceAction).mockResolvedValue({ ok: true, data: { removed: wedding } });
  board([]);
  const dialog = await openNew();
  await userEvent.selectOptions(dialog.getByLabelText('Persona'), 'Roger Beltrán');
  await userEvent.selectOptions(dialog.getByLabelText('Tipus de permís'), 'Casament o parella registrada');
  await userEvent.type(dialog.getByLabelText('Primer dia'), '10052027');
  expect(dialog.getByLabelText('Últim dia')).toHaveValue('24/05/2027');
  await userEvent.type(dialog.getByLabelText('Data del registre (opcional)'), '20052026');
  expect(dialog.getByText(/es pot fer fins al 20\/05\/2027/)).toBeInTheDocument();

  await userEvent.click(dialog.getByRole('button', { name: /falta cobrir del 10\/05 al 24\/05/i }));
  await userEvent.selectOptions(dialog.getByLabelText('Qui cobreix'), 'Pol Jiménez (corretorn)');
  await userEvent.clear(dialog.getByLabelText('Últim dia que cobreix'));
  await userEvent.type(dialog.getByLabelText('Últim dia que cobreix'), '16052027');
  expect(dialog.getByRole('button', { name: /falta cobrir del 17\/05 al 24\/05/i })).toBeInTheDocument();

  await userEvent.click(dialog.getByRole('button', { name: 'Apunta-la' }));
  // The registration date is not part of what is sent.
  expect(addAbsenceAction).toHaveBeenCalledWith('paulo-freire', weddingInput);
  await userEvent.click(await screen.findByRole('button', { name: 'Desfés' }));
  expect(deleteAbsenceAction).toHaveBeenCalledWith('paulo-freire', { absenceId: 'new' });
});

it("keeps the director's own last day when the first day changes", async () => {
  board([]);
  const dialog = await openNew();
  await userEvent.selectOptions(dialog.getByLabelText('Tipus de permís'), 'Casament o parella registrada');
  await userEvent.type(dialog.getByLabelText('Primer dia'), '10052027');
  await userEvent.clear(dialog.getByLabelText('Últim dia'));
  await userEvent.type(dialog.getByLabelText('Últim dia'), '20052027');
  await userEvent.clear(dialog.getByLabelText('Primer dia'));
  await userEvent.type(dialog.getByLabelText('Primer dia'), '11052027');
  expect(dialog.getByLabelText('Últim dia')).toHaveValue('20/05/2027');
});

it('records an open sick leave without asking for a type, even after choosing one', async () => {
  vi.mocked(addAbsenceAction).mockResolvedValue({ ok: true, data: { id: 'new' } });
  board([]);
  const dialog = await openNew();
  await userEvent.selectOptions(dialog.getByLabelText('Persona'), 'David Valls');
  await userEvent.selectOptions(dialog.getByLabelText('Tipus de permís'), 'Mudança');
  await userEvent.click(dialog.getByRole('radio', { name: /Baixa/ }));
  expect(dialog.queryByLabelText('Tipus de permís')).toBeNull();
  expect(dialog.getByText(/No escriguis enlloc el motiu/)).toBeInTheDocument();
  await userEvent.type(dialog.getByLabelText('Primer dia'), '12042027');
  await userEvent.click(dialog.getByRole('checkbox', { name: 'Encara no se sap quan torna' }));
  await userEvent.click(dialog.getByRole('checkbox', { name: 'No cal cobrir-ho' }));
  await userEvent.click(dialog.getByRole('button', { name: 'Apunta-la' }));
  expect(addAbsenceAction).toHaveBeenCalledWith('paulo-freire', {
    personId: DAVID, kind: 'sick', permitType: '', startsOn: '12/04/2027', endsOn: '', openEnded: true, coverNotNeeded: true, covers: [],
  });
});

it('does not ask for the person before she tries to save', async () => {
  board([]);
  const dialog = await openNew();
  await userEvent.click(dialog.getByRole('radio', { name: /Baixa/ }));
  expect(dialog.queryByText('Tria una persona.')).toBeNull();
  await userEvent.click(dialog.getByRole('button', { name: 'Apunta-la' }));
  expect(await dialog.findByText('Tria una persona.')).toBeInTheDocument();
  expect(addAbsenceAction).not.toHaveBeenCalled();
});

it('opens the uncovered days ready to choose who, and asks for a person before saving', async () => {
  vi.mocked(updateAbsenceAction).mockResolvedValue({ ok: true, data: { before: wedding } });
  board([wedding]);
  await userEvent.click(screen.getByRole('button', { name: /^Tria qui cobreix Roger Beltrán/ }));
  const dialog = within(await screen.findByRole('dialog', { name: 'Roger Beltrán' }));
  const second = within(dialog.getByRole('group', { name: 'Tram 2' }));
  expect(second.getByLabelText('Primer dia que cobreix')).toHaveValue('17/05/2027');
  expect(dialog.queryByText('Tots els dies estan coberts.')).toBeNull();
  await userEvent.click(dialog.getByRole('button', { name: 'Desa els canvis' }));
  expect(await second.findByText('Tria qui cobreix o treu el tram.')).toBeInTheDocument();
  expect(updateAbsenceAction).not.toHaveBeenCalled();

  await userEvent.selectOptions(second.getByLabelText('Qui cobreix'), 'Una altra persona…');
  await userEvent.type(second.getByLabelText('Nom de qui cobreix'), 'Júlia R.');
  expect(dialog.getByText('Tots els dies estan coberts.')).toBeInTheDocument();
  await userEvent.click(dialog.getByRole('button', { name: 'Desa els canvis' }));
  expect(updateAbsenceAction).toHaveBeenCalledWith('paulo-freire', WEDDING, {
    ...weddingInput,
    covers: [...weddingInput.covers, { who: 'other', name: 'Júlia R.', startsOn: '17/05/2027', endsOn: '24/05/2027' }],
  });
  await userEvent.click(await screen.findByRole('button', { name: 'Desfés' }));
  expect(updateAbsenceAction).toHaveBeenLastCalledWith('paulo-freire', WEDDING, weddingInput);
});

it('saves "No cal cobrir-ho" even with an unfinished stretch', async () => {
  vi.mocked(updateAbsenceAction).mockResolvedValue({ ok: true, data: { before: wedding } });
  board([wedding]);
  await userEvent.click(screen.getByRole('button', { name: /^Tria qui cobreix Roger Beltrán/ }));
  const dialog = within(await screen.findByRole('dialog'));
  await userEvent.click(dialog.getByRole('checkbox', { name: 'No cal cobrir-ho' }));
  await userEvent.click(dialog.getByRole('button', { name: 'Desa els canvis' }));
  expect(updateAbsenceAction).toHaveBeenCalledWith('paulo-freire', WEDDING, expect.objectContaining({ coverNotNeeded: true }));
});

it('keeps following the first day after a duration shortcut', async () => {
  board([]);
  const dialog = await openNew();
  await userEvent.selectOptions(dialog.getByLabelText('Tipus de permís'), "Mort d'un altre familiar");
  await userEvent.type(dialog.getByLabelText('Primer dia'), '10052027');
  await userEvent.click(dialog.getByRole('button', { name: '5 dies, si ha de viatjar' }));
  expect(dialog.getByLabelText('Últim dia')).toHaveValue('14/05/2027');
  await userEvent.clear(dialog.getByLabelText('Primer dia'));
  await userEvent.type(dialog.getByLabelText('Primer dia'), '12052027');
  // 17/05/2027 is a public holiday.
  expect(dialog.getByLabelText('Últim dia')).toHaveValue('19/05/2027');
});

it('closes an open sick leave with its last day', async () => {
  vi.mocked(updateAbsenceAction).mockResolvedValue({ ok: true, data: { before: sick } });
  board([sick]);
  await userEvent.click(screen.getByRole('button', { name: /David Valls/ }));
  const dialog = within(await screen.findByRole('dialog'));
  await userEvent.click(dialog.getByRole('checkbox', { name: 'Encara no se sap quan torna' }));
  await userEvent.type(dialog.getByLabelText('Últim dia'), '16042027');
  await userEvent.click(dialog.getByRole('button', { name: 'Desa els canvis' }));
  expect(updateAbsenceAction).toHaveBeenCalledWith('paulo-freire', SICK, expect.objectContaining({ kind: 'sick', permitType: '', endsOn: '16/04/2027', openEnded: false }));
});

it('deletes and can restore the absence with its cover', async () => {
  vi.mocked(deleteAbsenceAction).mockResolvedValue({ ok: true, data: { removed: wedding } });
  vi.mocked(addAbsenceAction).mockResolvedValue({ ok: true, data: { id: 'again' } });
  board([wedding]);
  await userEvent.click(within(group('Properament')).getByRole('button', { name: /Roger Beltrán/ }));
  await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Esborra' }));
  await userEvent.click(await screen.findByRole('button', { name: 'Desfés' }));
  expect(addAbsenceAction).toHaveBeenCalledWith('paulo-freire', weddingInput);
});
