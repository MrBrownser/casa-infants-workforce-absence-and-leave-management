import { beforeEach, expect, it, vi } from 'vitest';
import { requireDirector } from '@/lib/auth';
import { listAbsencesOf, listAwayOf, listCoveringElsewhere } from './absences-store';
import { getAbsences } from './absencies';
import { listPeopleOf } from './people-store';
import { listVacationRangesOf } from './vacations-store';

vi.mock('@/lib/auth', () => ({ requireDirector: vi.fn() }));
vi.mock('@/lib/prisma', () => ({ prisma: {} }));
vi.mock('./people-store', () => ({ listPeopleOf: vi.fn(async () => []) }));
vi.mock('./absences-store', () => ({
  listAbsencesOf: vi.fn(async () => []),
  listAwayOf: vi.fn(async () => []),
  listCoveringElsewhere: vi.fn(async () => []),
}));
vi.mock('./vacations-store', () => ({ listVacationRangesOf: vi.fn(async () => []) }));

const roger = { id: 'r', fullName: 'Roger Beltrán Camps', house: 'paulo-freire' as const, postKey: 'et', seat: 1, startedOn: null, active: true };

beforeEach(() => vi.clearAllMocks());

it('stops a non-director before any query', async () => {
  vi.mocked(requireDirector).mockRejectedValueOnce(new Error('NEXT_REDIRECT'));
  await expect(getAbsences('paulo-freire')).rejects.toThrow('NEXT_REDIRECT');
  expect(listPeopleOf).not.toHaveBeenCalled();
});

it('reads the absences and vacations of the people of the House', async () => {
  vi.mocked(listPeopleOf).mockResolvedValue([roger]);
  const view = await getAbsences('paulo-freire');
  expect(listAbsencesOf).toHaveBeenCalledWith({}, ['r']);
  expect(listVacationRangesOf).toHaveBeenCalledWith({}, ['r']);
  expect(listCoveringElsewhere).toHaveBeenCalledWith({}, ['r']);
  expect(view.people).toHaveLength(1);
});

it('also reads when someone who covers here from the other House is away', async () => {
  vi.mocked(listPeopleOf).mockResolvedValue([roger]);
  const range = { startsOn: '2027-05-10', endsOn: '2027-05-24' };
  vi.mocked(listAbsencesOf).mockResolvedValue([
    { ...range, id: 'a', personId: 'r', kind: 'permit', permitType: 'move', coverNotNeeded: false, covers: [{ ...range, personId: 'm', name: null, label: 'M', active: true }] },
  ]);
  await getAbsences('paulo-freire');
  expect(listVacationRangesOf).toHaveBeenCalledWith({}, ['r', 'm']);
  expect(listAwayOf).toHaveBeenCalledWith({}, ['m']);
});
