import 'server-only';
import { buildAbsencesView, type AbsencesView } from '@/lib/absences';
import { requireDirector } from '@/lib/auth';
import { todayInMadrid } from '@/lib/dates';
import type { HouseSlug } from '@/lib/houses';
import { prisma } from '@/lib/prisma';
import { listAbsencesOf, listAwayOf, listCoveringElsewhere } from './absences-store';
import { listPeopleOf } from './people-store';
import { listVacationRangesOf } from './vacations-store';

/** The Absències page of a House. Checks the director itself: pages and layouts render in parallel. */
export async function getAbsences(house: HouseSlug): Promise<AbsencesView> {
  await requireDirector();
  const people = await listPeopleOf(prisma, house);
  const ids = people.map((person) => person.id);
  const [absences, coveringElsewhere] = await Promise.all([listAbsencesOf(prisma, ids), listCoveringElsewhere(prisma, ids)]);
  // Someone who covers here may have moved to the other House since.
  const moved = [...new Set(absences.flatMap((a) => a.covers.flatMap((c) => c.personId ?? [])))].filter((id) => !ids.includes(id));
  const [vacations, awayElsewhere] = await Promise.all([listVacationRangesOf(prisma, [...ids, ...moved]), listAwayOf(prisma, moved)]);
  return buildAbsencesView({ house, today: todayInMadrid(), people, absences, vacations, awayElsewhere, coveringElsewhere });
}
