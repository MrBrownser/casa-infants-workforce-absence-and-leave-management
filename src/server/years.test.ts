import { expect, it, vi } from 'vitest';
import { requireDirector } from '@/lib/auth';
import { getShownYears } from './years';

const db = vi.hoisted(() => ({
  personYear: { findMany: vi.fn(async () => [{ year: 2027 }]) },
  ap: { findMany: vi.fn(async () => [{ year: 2026 }]) },
  vacationPeriod: { findMany: vi.fn(async () => [] as { year: number }[]) },
}));
vi.mock('@/lib/auth', () => ({ requireDirector: vi.fn() }));
vi.mock('@/lib/prisma', () => ({ prisma: db }));

it('stops a non-director before any query', async () => {
  vi.mocked(requireDirector).mockRejectedValueOnce(new Error('NEXT_REDIRECT'));
  await expect(getShownYears('paulo-freire')).rejects.toThrow('NEXT_REDIRECT');
  expect(db.ap.findMany).not.toHaveBeenCalled();
});

it('joins the years of balances, APs and vacations of the House and shared people', async () => {
  await expect(getShownYears('paulo-freire')).resolves.toEqual([2026, 2027]);
  expect(db.ap.findMany).toHaveBeenCalledWith(
    expect.objectContaining({ where: { person: { OR: [{ house: { slug: 'paulo-freire' } }, { houseId: null }] } } }),
  );
});
