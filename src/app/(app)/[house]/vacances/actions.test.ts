import { beforeEach, describe, expect, it, vi } from 'vitest';
import { revalidatePath } from 'next/cache';
import { requireDirector } from '@/lib/auth';
import * as people from '@/server/people-store';
import * as store from '@/server/vacations-store';
import { addVacationAction, deleteVacationAction, updateVacationAction } from './actions';

vi.mock('@/lib/auth', () => ({ requireDirector: vi.fn() }));
vi.mock('@/lib/prisma', () => ({ prisma: {} }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/server/people-store', () => ({ findPerson: vi.fn() }));
vi.mock('@/server/vacations-store', () => ({
  createVacation: vi.fn(async () => 'new'),
  findVacation: vi.fn(),
  updateVacation: vi.fn(async () => true),
  deleteVacation: vi.fn(async () => true),
}));

const ID = '0b6f2a52-1c4e-4f7a-9a51-2f3d7c1e8a90';
const PERIOD = '5d1f7c2e-8a3b-4c9d-9e0f-1a2b3c4d5e6f';
const roger = { id: ID, fullName: 'Roger Beltrán Camps', house: 'paulo-freire' as const, postKey: 'et', seat: 1, startedOn: null, active: true };
const form = { personId: ID, year: 2027, startsOn: '02/08/2027', endsOn: '15/08/2027', status: 'requested' };
const stored = { id: PERIOD, personId: ID, year: 2027, startsOn: '2027-08-02', endsOn: '2027-08-15', status: 'requested' as const };
const change = { periodId: PERIOD, startsOn: '02/08/2027', endsOn: '15/08/2027', status: 'accepted' };

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireDirector).mockResolvedValue({ userId: 'user_1', name: 'Marta' });
  vi.mocked(people.findPerson).mockResolvedValue(roger);
  vi.mocked(store.findVacation).mockResolvedValue(stored);
});

it('stops a non-director before anything is read or written', async () => {
  vi.mocked(requireDirector).mockRejectedValue(new Error('NEXT_REDIRECT'));
  await expect(addVacationAction('paulo-freire', form)).rejects.toThrow('NEXT_REDIRECT');
  await expect(updateVacationAction('paulo-freire', change)).rejects.toThrow('NEXT_REDIRECT');
  await expect(deleteVacationAction('paulo-freire', { periodId: PERIOD })).rejects.toThrow('NEXT_REDIRECT');
  expect(store.findVacation).not.toHaveBeenCalled();
  expect(store.createVacation).not.toHaveBeenCalled();
});

it('rejects a person of the other House on every write', async () => {
  const message = "Aquesta persona no és d'aquesta casa.";
  await expect(addVacationAction('carme-aymerich', form)).resolves.toEqual({ ok: false, message });
  await expect(updateVacationAction('carme-aymerich', change)).resolves.toEqual({ ok: false, message });
  await expect(deleteVacationAction('carme-aymerich', { periodId: PERIOD })).resolves.toEqual({ ok: false, message });
  expect(store.createVacation).not.toHaveBeenCalled();
  expect(store.updateVacation).not.toHaveBeenCalled();
  expect(store.deleteVacation).not.toHaveBeenCalled();
});

describe('addVacationAction', () => {
  it('saves and refreshes Vacances and Saldos', async () => {
    await expect(addVacationAction('paulo-freire', form)).resolves.toEqual({ ok: true, data: { id: 'new' } });
    expect(store.createVacation).toHaveBeenCalledWith({}, { personId: ID, year: 2027, startsOn: '2027-08-02', endsOn: '2027-08-15', status: 'requested' });
    expect(revalidatePath).toHaveBeenCalledWith('/[house]/vacances', 'page');
    expect(revalidatePath).toHaveBeenCalledWith('/[house]/saldos', 'page');
    expect(revalidatePath).toHaveBeenCalledWith('/[house]/absencies', 'page');
  });

  it('saves a period that breaks a rule: rules only warn', async () => {
    expect((await addVacationAction('paulo-freire', { ...form, endsOn: '03/08/2027' })).ok).toBe(true);
  });

  it.each([
    [{ endsOn: '01/08/2027' }, "L'últim dia no pot ser abans del primer."],
    [{ endsOn: '01/02/2028' }, 'Les dates han de ser entre el 01/01/2027 i el 31/01/2028.'],
    [{ startsOn: '31/02/2027' }, 'Escriu la data com dd/mm/aaaa.'],
    [{ personId: '' }, 'Tria una persona.'],
  ])('rejects %o', async (over, message) => {
    await expect(addVacationAction('paulo-freire', { ...form, ...over })).resolves.toEqual({ ok: false, message });
    expect(store.createVacation).not.toHaveBeenCalled();
  });
});

describe('updateVacationAction', () => {
  it('accepts and returns the period as it was', async () => {
    await expect(updateVacationAction('paulo-freire', change)).resolves.toEqual({ ok: true, data: { before: stored } });
    expect(store.updateVacation).toHaveBeenCalledWith({}, PERIOD, { startsOn: '2027-08-02', endsOn: '2027-08-15', status: 'accepted' });
  });

  it('checks the date window with the stored year', async () => {
    expect((await updateVacationAction('paulo-freire', { ...change, startsOn: '02/08/2026', endsOn: '15/08/2026' })).ok).toBe(false);
    expect(store.updateVacation).not.toHaveBeenCalled();
  });

  it('explains why an accepted period does not move', async () => {
    vi.mocked(store.findVacation).mockResolvedValue({ ...stored, status: 'accepted' });
    vi.mocked(store.updateVacation).mockResolvedValueOnce(false);
    const result = await updateVacationAction('paulo-freire', { ...change, endsOn: '22/08/2027' });
    expect(result).toMatchObject({ ok: false, message: expect.stringContaining('torna-les a pendents') });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe('deleteVacationAction', () => {
  it('returns what is needed to undo it, and says when it is gone', async () => {
    await expect(deleteVacationAction('paulo-freire', { periodId: PERIOD })).resolves.toEqual({ ok: true, data: { removed: stored } });
    vi.mocked(store.findVacation).mockResolvedValue(null);
    await expect(deleteVacationAction('paulo-freire', { periodId: PERIOD })).resolves.toEqual({ ok: false, message: 'Aquestes vacances ja no existeixen.' });
  });
});
