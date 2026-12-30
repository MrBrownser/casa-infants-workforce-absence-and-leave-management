import { expect, it, vi } from 'vitest';
import { requireDirector } from '@/lib/auth';
import { getAbsences } from '@/server/absencies';
import { AbsencesContent } from './absencies-content';

vi.mock('@/lib/auth', () => ({ requireDirector: vi.fn() }));
vi.mock('@/server/absencies', () => ({ getAbsences: vi.fn() }));
vi.mock('./actions', () => ({ addAbsenceAction: vi.fn(), updateAbsenceAction: vi.fn(), deleteAbsenceAction: vi.fn() }));
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
  unstable_rethrow: vi.fn(),
}));

const props = (house: string) => ({ params: Promise.resolve({ house }) });

it('checks the director and the House before reading', async () => {
  vi.mocked(requireDirector).mockRejectedValueOnce(new Error('NEXT_REDIRECT'));
  await expect(AbsencesContent(props('paulo-freire'))).rejects.toThrow('NEXT_REDIRECT');
  await expect(AbsencesContent(props('nowhere'))).rejects.toThrow('NEXT_NOT_FOUND');
  expect(getAbsences).not.toHaveBeenCalled();
  await AbsencesContent(props('paulo-freire'));
  expect(getAbsences).toHaveBeenCalledWith('paulo-freire');
});
