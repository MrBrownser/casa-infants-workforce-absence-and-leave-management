import { expect, it, vi } from 'vitest';
import { requireDirector } from '@/lib/auth';
import { getVacations } from '@/server/vacances';
import { VacancesContent } from './vacances-content';

vi.mock('@/lib/auth', () => ({ requireDirector: vi.fn() }));
vi.mock('@/server/years', () => ({ getShownYears: vi.fn(async () => [2027]) }));
vi.mock('@/server/vacances', () => ({ getVacations: vi.fn() }));
vi.mock('./actions', () => ({ addVacationAction: vi.fn(), updateVacationAction: vi.fn(), deleteVacationAction: vi.fn() }));
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
  unstable_rethrow: vi.fn(),
}));

const props = (house: string, year?: string) => ({ params: Promise.resolve({ house }), searchParams: Promise.resolve({ year }) });

it('checks the director and the House before reading, and shows 2027 when 2026 holds no data', async () => {
  vi.mocked(requireDirector).mockRejectedValueOnce(new Error('NEXT_REDIRECT'));
  await expect(VacancesContent(props('paulo-freire'))).rejects.toThrow('NEXT_REDIRECT');
  await expect(VacancesContent(props('nowhere'))).rejects.toThrow('NEXT_NOT_FOUND');
  expect(getVacations).not.toHaveBeenCalled();
  await VacancesContent(props('paulo-freire', '2026'));
  expect(getVacations).toHaveBeenCalledWith('paulo-freire', 2027);
});
