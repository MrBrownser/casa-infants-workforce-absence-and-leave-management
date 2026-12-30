// @vitest-environment node
import { beforeEach, expect, it, vi } from 'vitest';
import type { PrismaClient } from '@/generated/prisma/client';
import { coverPeopleExist, listAbsencesOf, listAwayOf, listCoveringElsewhere, updateAbsence } from './absences-store';

const day = (iso: string) => new Date(`${iso}T00:00:00Z`);
const absence = {
  findMany: vi.fn(async (): Promise<unknown[]> => []),
  updateMany: vi.fn(async () => ({ count: 1 })),
};
const absenceCover = { findMany: vi.fn(async (): Promise<unknown[]> => []), deleteMany: vi.fn(), createMany: vi.fn() };
const person = { count: vi.fn(async () => 1) };
const tx = { absence, absenceCover };
const db = { ...tx, person, $transaction: (run: (client: typeof tx) => unknown) => run(tx) } as unknown as PrismaClient;

beforeEach(() => vi.clearAllMocks());

it('never reads the type of a permit, nor who covers, for other pages', async () => {
  absence.findMany.mockResolvedValueOnce([{ id: 'a', personId: 'p', kind: 'sick', startsOn: day('2027-04-05'), endsOn: null }]);
  await expect(listAwayOf(db, ['p'])).resolves.toEqual([{ id: 'a', personId: 'p', kind: 'sick', startsOn: '2027-04-05', endsOn: null }]);
  expect(absence.findMany).toHaveBeenCalledWith(
    expect.objectContaining({ select: { id: true, personId: true, kind: true, startsOn: true, endsOn: true } }),
  );
});

it('reads the absences with the name of whoever covers', async () => {
  const cover = { startsOn: day('2027-05-10'), endsOn: day('2027-05-16') };
  absence.findMany.mockResolvedValueOnce([
    {
      id: 'a', personId: 'p', kind: 'permit', permitType: 'marriage', startsOn: day('2027-05-10'), endsOn: day('2027-05-24'), coverNotNeeded: false,
      covers: [{ ...cover, personId: 'q', name: null, person: { fullName: 'Pol', active: false } }, { ...cover, personId: null, name: 'Júlia R.', person: null }],
    },
  ]);
  const [read] = await listAbsencesOf(db, ['p']);
  expect(read).toMatchObject({ permitType: 'marriage', startsOn: '2027-05-10', endsOn: '2027-05-24' });
  expect(read.covers).toEqual([
    { personId: 'q', name: null, label: 'Pol', active: false, startsOn: '2027-05-10', endsOn: '2027-05-16' },
    { personId: null, name: 'Júlia R.', label: 'Júlia R.', active: true, startsOn: '2027-05-10', endsOn: '2027-05-16' },
  ]);
});

it('reads what these people cover for others, without the type of the absence', async () => {
  absenceCover.findMany.mockResolvedValueOnce([
    { absenceId: 'a', personId: 'q', startsOn: day('2027-05-10'), endsOn: null, absence: { person: { fullName: 'Altra' } } },
  ]);
  await expect(listCoveringElsewhere(db, ['q'])).resolves.toEqual([{ absenceId: 'a', personId: 'q', absentName: 'Altra', startsOn: '2027-05-10', endsOn: null }]);
  const [query] = absenceCover.findMany.mock.calls[0] as unknown as [{ where: unknown; select: unknown }];
  expect(query.where).toEqual({ personId: { in: ['q'] }, absence: { personId: { notIn: ['q'] }, person: { active: true } } });
  expect(JSON.stringify(query.select)).not.toMatch(/permitType|kind/);
});

it('replaces the stretches in the same transaction, and touches nothing when the absence is gone', async () => {
  const next = {
    personId: 'p', kind: 'sick' as const, permitType: null, startsOn: '2027-04-05', endsOn: null, coverNotNeeded: false,
    covers: [{ personId: 'q', name: null, startsOn: '2027-04-05', endsOn: null }],
  };
  await expect(updateAbsence(db, 'a', next)).resolves.toBe(true);
  expect(absence.updateMany).toHaveBeenCalledWith({
    where: { id: 'a' },
    data: { kind: 'sick', permitType: null, coverNotNeeded: false, startsOn: day('2027-04-05'), endsOn: null },
  });
  expect(absenceCover.deleteMany).toHaveBeenCalledWith({ where: { absenceId: 'a' } });
  expect(absenceCover.createMany).toHaveBeenCalledWith({ data: [{ absenceId: 'a', personId: 'q', name: null, startsOn: day('2027-04-05'), endsOn: null }] });

  vi.clearAllMocks();
  absence.updateMany.mockResolvedValueOnce({ count: 0 });
  await expect(updateAbsence(db, 'a', next)).resolves.toBe(false);
  expect(absenceCover.deleteMany).not.toHaveBeenCalled();
});

it('reads nothing for nobody, and checks each covering person once', async () => {
  await expect(listAbsencesOf(db, [])).resolves.toEqual([]);
  await expect(listAwayOf(db, [])).resolves.toEqual([]);
  expect(absence.findMany).not.toHaveBeenCalled();
  const cover = { name: null, startsOn: '2027-04-05', endsOn: null };
  await expect(coverPeopleExist(db, [{ ...cover, personId: null, name: 'Júlia' }])).resolves.toBe(true);
  expect(person.count).not.toHaveBeenCalled();
  await expect(coverPeopleExist(db, [{ ...cover, personId: 'q' }, { ...cover, personId: 'q' }])).resolves.toBe(true);
  await expect(coverPeopleExist(db, [{ ...cover, personId: 'q' }, { ...cover, personId: 'r' }])).resolves.toBe(false);
});
