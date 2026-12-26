// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import type { PrismaClient } from '@/generated/prisma/client';
import { listVacationsOf, updateVacation } from './vacations-store';

const updateMany = vi.fn(async () => ({ count: 1 }));
const findMany = vi.fn(async () => []);
const db = { vacationPeriod: { updateMany, findMany } } as unknown as PrismaClient;
const dates = { startsOn: '2027-08-02', endsOn: '2027-08-15' };
const stored = { startsOn: new Date('2027-08-02T00:00:00Z'), endsOn: new Date('2027-08-15T00:00:00Z') };

describe('updateVacation', () => {
  it('accepts a request, but never moves an accepted period', async () => {
    await expect(updateVacation(db, 'v1', { ...dates, status: 'accepted' })).resolves.toBe(true);
    expect(updateMany).toHaveBeenLastCalledWith({ where: { id: 'v1', OR: [{ status: 'requested' }, stored] }, data: { ...stored, status: 'accepted' } });
  });

  it('goes back to requested whatever the status, and reports a missing period', async () => {
    updateMany.mockResolvedValueOnce({ count: 0 });
    await expect(updateVacation(db, 'v1', { ...dates, status: 'requested' })).resolves.toBe(false);
    expect(updateMany).toHaveBeenLastCalledWith({ where: { id: 'v1' }, data: { ...stored, status: 'requested' } });
  });
});

it('listVacationsOf reads nothing for nobody', async () => {
  await expect(listVacationsOf(db, [], 2027)).resolves.toEqual([]);
  expect(findMany).not.toHaveBeenCalled();
});
