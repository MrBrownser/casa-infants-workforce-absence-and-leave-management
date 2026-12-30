import { beforeEach, describe, expect, it, vi } from 'vitest';
import { revalidatePath } from 'next/cache';
import { requireDirector } from '@/lib/auth';
import * as store from '@/server/absences-store';
import * as people from '@/server/people-store';
import { addAbsenceAction, deleteAbsenceAction, updateAbsenceAction } from './actions';

vi.mock('@/lib/auth', () => ({ requireDirector: vi.fn() }));
vi.mock('@/lib/prisma', () => ({ prisma: {} }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/server/people-store', () => ({ findPerson: vi.fn() }));
vi.mock('@/server/absences-store', () => ({
  createAbsence: vi.fn(async () => 'new'),
  findAbsence: vi.fn(),
  updateAbsence: vi.fn(async () => true),
  deleteAbsence: vi.fn(async () => true),
  coverPeopleExist: vi.fn(async () => true),
}));

const ID = '0b6f2a52-1c4e-4f7a-9a51-2f3d7c1e8a90';
const POL = '1c7a3b63-2d5f-4a8b-8b62-3e4f8d2f9ba1';
const ABSENCE = '5d1f7c2e-8a3b-4c9d-9e0f-1a2b3c4d5e6f';
const roger = { id: ID, fullName: 'Roger Beltrán Camps', house: 'paulo-freire' as const, postKey: 'et', seat: 1, startedOn: null, active: true };
const form = {
  personId: ID, kind: 'permit', permitType: 'marriage', startsOn: '10/05/2027', endsOn: '24/05/2027', openEnded: false, coverNotNeeded: false,
  covers: [{ who: POL, name: '', startsOn: '10/05/2027', endsOn: '16/05/2027' }],
};
const saved = {
  personId: ID, kind: 'permit' as const, permitType: 'marriage', startsOn: '2027-05-10', endsOn: '2027-05-24', coverNotNeeded: false,
  covers: [{ personId: POL, name: null, startsOn: '2027-05-10', endsOn: '2027-05-16' }],
};
const stored = { ...saved, id: ABSENCE, covers: [{ ...saved.covers[0], label: 'Pol Jiménez Alcover', active: true }] };

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireDirector).mockResolvedValue({ userId: 'user_1', name: 'Marta' });
  vi.mocked(people.findPerson).mockResolvedValue(roger);
  vi.mocked(store.findAbsence).mockResolvedValue(stored);
  vi.mocked(store.coverPeopleExist).mockResolvedValue(true);
});

const nothingWritten = () => {
  expect(store.createAbsence).not.toHaveBeenCalled();
  expect(store.updateAbsence).not.toHaveBeenCalled();
  expect(store.deleteAbsence).not.toHaveBeenCalled();
};

it('stops a non-director before anything is read or written', async () => {
  vi.mocked(requireDirector).mockRejectedValue(new Error('NEXT_REDIRECT'));
  await expect(addAbsenceAction('paulo-freire', form)).rejects.toThrow('NEXT_REDIRECT');
  await expect(updateAbsenceAction('paulo-freire', ABSENCE, form)).rejects.toThrow('NEXT_REDIRECT');
  await expect(deleteAbsenceAction('paulo-freire', { absenceId: ABSENCE })).rejects.toThrow('NEXT_REDIRECT');
  expect(store.findAbsence).not.toHaveBeenCalled();
  nothingWritten();
});

it('rejects a person of the other House on every write', async () => {
  const failure = { ok: false, message: "Aquesta persona no és d'aquesta casa." };
  await expect(addAbsenceAction('carme-aymerich', form)).resolves.toEqual(failure);
  await expect(updateAbsenceAction('carme-aymerich', ABSENCE, form)).resolves.toEqual(failure);
  await expect(deleteAbsenceAction('carme-aymerich', { absenceId: ABSENCE })).resolves.toEqual(failure);
  nothingWritten();
});

it('rejects an unknown House and someone unknown covering', async () => {
  expect((await addAbsenceAction('nowhere', form)).ok).toBe(false);
  vi.mocked(store.coverPeopleExist).mockResolvedValue(false);
  expect((await addAbsenceAction('paulo-freire', form)).ok).toBe(false);
  expect((await updateAbsenceAction('paulo-freire', ABSENCE, form)).ok).toBe(false);
  nothingWritten();
});

describe('addAbsenceAction', () => {
  it('saves and refreshes Absències and Vacances', async () => {
    await expect(addAbsenceAction('paulo-freire', form)).resolves.toEqual({ ok: true, data: { id: 'new' } });
    expect(store.createAbsence).toHaveBeenCalledWith({}, saved);
    expect(revalidatePath).toHaveBeenCalledWith('/[house]/absencies', 'page');
    expect(revalidatePath).toHaveBeenCalledWith('/[house]/vacances', 'page');
  });

  it('saves a permit longer than its type allows: rules only warn', async () => {
    expect((await addAbsenceAction('paulo-freire', { ...form, endsOn: '30/06/2027' })).ok).toBe(true);
  });

  it('never saves a type, or anything else sent, on a sick leave', async () => {
    await expect(addAbsenceAction('paulo-freire', { ...form, kind: 'sick' })).resolves.toEqual({ ok: false, message: 'Una baixa no porta tipus.' });
    nothingWritten();
    await addAbsenceAction('paulo-freire', { ...form, kind: 'sick', permitType: '', reason: 'x', registeredOn: '08/05/2027' });
    expect(store.createAbsence).toHaveBeenCalledWith({}, { ...saved, kind: 'sick', permitType: null });
  });
});

describe('updateAbsenceAction', () => {
  it('replaces it and returns how it was', async () => {
    await expect(updateAbsenceAction('paulo-freire', ABSENCE, { ...form, endsOn: '14/05/2027' })).resolves.toEqual({ ok: true, data: { before: stored } });
    expect(store.updateAbsence).toHaveBeenCalledWith({}, ABSENCE, { ...saved, endsOn: '2027-05-14', covers: [{ ...saved.covers[0], endsOn: '2027-05-14' }] });
  });

  it('does not change whose absence it is, nor one that is gone', async () => {
    expect((await updateAbsenceAction('paulo-freire', ABSENCE, { ...form, personId: POL, covers: [] })).ok).toBe(false);
    vi.mocked(store.findAbsence).mockResolvedValue(null);
    await expect(updateAbsenceAction('paulo-freire', ABSENCE, form)).resolves.toEqual({ ok: false, message: 'Aquesta absència ja no existeix.' });
    nothingWritten();
  });
});

it('deleteAbsenceAction returns what is needed to undo it, and says when it is gone', async () => {
  await expect(deleteAbsenceAction('paulo-freire', { absenceId: ABSENCE })).resolves.toEqual({ ok: true, data: { removed: stored } });
  vi.mocked(store.findAbsence).mockResolvedValue(null);
  await expect(deleteAbsenceAction('paulo-freire', { absenceId: ABSENCE })).resolves.toEqual({ ok: false, message: 'Aquesta absència ja no existeix.' });
});
