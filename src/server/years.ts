import 'server-only';
import { requireDirector } from '@/lib/auth';
import type { HouseSlug } from '@/lib/houses';
import { prisma } from '@/lib/prisma';
import { shownYears } from '@/lib/years';
import { listYearsWithData } from './years-store';

/** The years the switcher of a House offers. Checks the director itself: pages and layouts render in parallel. */
export async function getShownYears(house: HouseSlug): Promise<number[]> {
  await requireDirector();
  return shownYears(await listYearsWithData(prisma, house));
}
