import 'server-only';
import { requireDirector } from '@/lib/auth';
import { todayInMadrid } from '@/lib/dates';
import type { HouseSlug } from '@/lib/houses';
import { prisma } from '@/lib/prisma';
import { buildVacationsView, type VacationsView } from '@/lib/vacations';
import { listAwayOf } from './absences-store';
import { listOpeningBalancesOf } from './aps-store';
import { listPeopleOf } from './people-store';
import { listVacationsOf } from './vacations-store';

/** The Vacances page of a House and year. Checks the director itself: pages and layouts render in parallel. */
export async function getVacations(house: HouseSlug, year: number): Promise<VacationsView> {
  await requireDirector();
  const people = await listPeopleOf(prisma, house);
  const ids = people.map((person) => person.id);
  // `listAwayOf` never reads the type of a permit: only Absències shows it.
  const [openings, periods, absences] = await Promise.all([
    listOpeningBalancesOf(prisma, ids, year),
    listVacationsOf(prisma, ids, year),
    listAwayOf(prisma, ids),
  ]);
  return buildVacationsView({ house, year, people, openings, periods, absences, today: todayInMadrid() });
}
