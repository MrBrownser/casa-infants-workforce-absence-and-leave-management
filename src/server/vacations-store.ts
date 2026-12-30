// Vacation persistence with the Prisma client passed in. No auth and no
// `server-only` here so the dev seed can use it; app code goes through
// src/server/vacances.ts and the Server Functions, which check the director first.
import { Prisma, type PrismaClient } from '@/generated/prisma/client';
import type { VacationRange } from '@/lib/absences';
import { dateToIsoDate, isoDateToDate, type IsoDate } from '@/lib/dates';
import type { VacationPeriod, VacationStatus } from '@/lib/vacations';

const periodSelect = { id: true, personId: true, year: true, startsOn: true, endsOn: true, status: true } satisfies Prisma.VacationPeriodSelect;

type PeriodRow = Prisma.VacationPeriodGetPayload<{ select: typeof periodSelect }>;

const toRecord = (row: PeriodRow): VacationPeriod => ({ ...row, startsOn: dateToIsoDate(row.startsOn), endsOn: dateToIsoDate(row.endsOn) });

export async function listVacationsOf(db: PrismaClient, personIds: readonly string[], year: number): Promise<VacationPeriod[]> {
  if (personIds.length === 0) return [];
  const rows = await db.vacationPeriod.findMany({
    where: { personId: { in: [...personIds] }, year },
    select: periodSelect,
    orderBy: [{ startsOn: 'asc' }, { createdAt: 'asc' }],
  });
  return rows.map(toRecord);
}

/** Every vacation of these people, whatever its year and status: Absències warns about coincidences. */
export async function listVacationRangesOf(db: PrismaClient, personIds: readonly string[]): Promise<VacationRange[]> {
  if (personIds.length === 0) return [];
  const rows = await db.vacationPeriod.findMany({
    where: { personId: { in: [...personIds] } },
    select: { personId: true, startsOn: true, endsOn: true, status: true },
    orderBy: { startsOn: 'asc' },
  });
  return rows.map(({ status, personId, startsOn, endsOn }) => ({
    personId,
    startsOn: dateToIsoDate(startsOn),
    endsOn: dateToIsoDate(endsOn),
    accepted: status === 'accepted',
  }));
}

export async function findVacation(db: PrismaClient, id: string): Promise<VacationPeriod | null> {
  const row = await db.vacationPeriod.findUnique({ where: { id }, select: periodSelect });
  return row ? toRecord(row) : null;
}

export async function createVacation(db: PrismaClient, input: Omit<VacationPeriod, 'id'>): Promise<string> {
  const { personId, year, status } = input;
  const created = await db.vacationPeriod.create({
    data: { personId, year, status, startsOn: isoDateToDate(input.startsOn), endsOn: isoDateToDate(input.endsOn) },
    select: { id: true },
  });
  return created.id;
}

/**
 * Changes dates and status. False when nothing changed: the period is gone, or
 * it is accepted and would keep that status with other dates (an accepted
 * period does not move; it goes back to requested first).
 */
export async function updateVacation(
  db: PrismaClient,
  id: string,
  next: { startsOn: IsoDate; endsOn: IsoDate; status: VacationStatus },
): Promise<boolean> {
  const dates = { startsOn: isoDateToDate(next.startsOn), endsOn: isoDateToDate(next.endsOn) };
  const { count } = await db.vacationPeriod.updateMany({
    where: { id, ...(next.status === 'accepted' ? { OR: [{ status: 'requested' as const }, dates] } : {}) },
    data: { ...dates, status: next.status },
  });
  return count === 1;
}

/** A real delete (GDPR minimisation). False when it was already gone. */
export async function deleteVacation(db: PrismaClient, id: string): Promise<boolean> {
  const { count } = await db.vacationPeriod.deleteMany({ where: { id } });
  return count === 1;
}
