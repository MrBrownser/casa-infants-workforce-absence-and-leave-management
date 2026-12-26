// The years that hold data, with the Prisma client passed in. No auth here: app
// code goes through src/server/years.ts, which checks the director first.
import type { PrismaClient } from '@/generated/prisma/client';
import type { HouseSlug } from '@/lib/houses';

/** Years with opening balances, APs or vacations of anyone of the House or of a shared post, former members included. */
export async function listYearsWithData(db: PrismaClient, house: HouseSlug): Promise<number[]> {
  const query = {
    where: { person: { OR: [{ house: { slug: house } }, { houseId: null }] } },
    distinct: ['year' as const],
    select: { year: true },
  };
  const rows = await Promise.all([db.personYear.findMany(query), db.ap.findMany(query), db.vacationPeriod.findMany(query)]);
  return [...new Set(rows.flat().map((row) => row.year))];
}
