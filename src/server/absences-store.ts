// Absence persistence with the Prisma client passed in. No auth and no
// `server-only` here so the dev seed can use it; app code goes through
// src/server/absencies.ts and the Server Functions, which check the director first.
import { Prisma, type PrismaClient } from '@/generated/prisma/client';
import type { AwayRecord, OpenRange } from '@/lib/absence-kinds';
import type { Absence, AbsenceInput, Cover, Covering } from '@/lib/absences';
import { dateToIsoDate, isoDateToDate } from '@/lib/dates';

const absenceSelect = {
  id: true,
  personId: true,
  kind: true,
  permitType: true,
  startsOn: true,
  endsOn: true,
  coverNotNeeded: true,
  covers: {
    select: { personId: true, name: true, startsOn: true, endsOn: true, person: { select: { fullName: true, active: true } } },
    orderBy: { startsOn: 'asc' },
  },
} satisfies Prisma.AbsenceSelect;

/** What Vacances may read. Never add the type of a permit here (design D6). */
const awaySelect = { id: true, personId: true, kind: true, startsOn: true, endsOn: true } satisfies Prisma.AbsenceSelect;

type AbsenceRow = Prisma.AbsenceGetPayload<{ select: typeof absenceSelect }>;

const toIso = (row: { startsOn: Date; endsOn: Date | null }): OpenRange => ({
  startsOn: dateToIsoDate(row.startsOn),
  endsOn: row.endsOn && dateToIsoDate(row.endsOn),
});
const toDates = ({ startsOn, endsOn }: OpenRange) => ({ startsOn: isoDateToDate(startsOn), endsOn: endsOn && isoDateToDate(endsOn) });

const toRecord = ({ covers, ...row }: AbsenceRow): Absence => ({
  ...row,
  ...toIso(row),
  covers: covers.map(({ person, ...cover }) => ({ ...cover, ...toIso(cover), label: person?.fullName ?? cover.name ?? '', active: person?.active ?? true })),
});

const toCoverRow = (cover: Cover) => ({ personId: cover.personId, name: cover.name, ...toDates(cover) });

const toData = ({ kind, permitType, coverNotNeeded, ...range }: AbsenceInput) => ({ kind, permitType, coverNotNeeded, ...toDates(range) });

export async function listAbsencesOf(db: PrismaClient, personIds: readonly string[]): Promise<Absence[]> {
  if (personIds.length === 0) return [];
  const rows = await db.absence.findMany({
    where: { personId: { in: [...personIds] } },
    select: absenceSelect,
    orderBy: [{ startsOn: 'asc' }, { createdAt: 'asc' }],
  });
  return rows.map(toRecord);
}

/** Who is away and when, without the type of a permit. */
export async function listAwayOf(db: PrismaClient, personIds: readonly string[]): Promise<AwayRecord[]> {
  if (personIds.length === 0) return [];
  const rows = await db.absence.findMany({ where: { personId: { in: [...personIds] } }, select: awaySelect, orderBy: { startsOn: 'asc' } });
  return rows.map((row) => ({ ...row, ...toIso(row) }));
}

/** What these people cover for anyone who is not one of them: shared posts also cover in the other House. */
export async function listCoveringElsewhere(db: PrismaClient, personIds: readonly string[]): Promise<Covering[]> {
  if (personIds.length === 0) return [];
  const ids = [...personIds];
  const rows = await db.absenceCover.findMany({
    where: { personId: { in: ids }, absence: { personId: { notIn: ids }, person: { active: true } } },
    select: { absenceId: true, personId: true, startsOn: true, endsOn: true, absence: { select: { person: { select: { fullName: true } } } } },
    orderBy: { startsOn: 'asc' },
  });
  return rows.flatMap(({ absence, personId, ...row }) => (personId ? [{ ...row, ...toIso(row), personId, absentName: absence.person.fullName }] : []));
}

export async function findAbsence(db: PrismaClient, id: string): Promise<Absence | null> {
  const row = await db.absence.findUnique({ where: { id }, select: absenceSelect });
  return row ? toRecord(row) : null;
}

export async function createAbsence(db: PrismaClient, input: AbsenceInput): Promise<string> {
  const created = await db.absence.create({
    data: { personId: input.personId, ...toData(input), covers: { create: input.covers.map(toCoverRow) } },
    select: { id: true },
  });
  return created.id;
}

/** Replaces everything but the person, stretches included. False when it is gone. */
export async function updateAbsence(db: PrismaClient, id: string, next: AbsenceInput): Promise<boolean> {
  return db.$transaction(async (tx) => {
    const { count } = await tx.absence.updateMany({ where: { id }, data: toData(next) });
    if (count === 0) return false;
    await tx.absenceCover.deleteMany({ where: { absenceId: id } });
    if (next.covers.length > 0) await tx.absenceCover.createMany({ data: next.covers.map((cover) => ({ absenceId: id, ...toCoverRow(cover) })) });
    return true;
  });
}

/** A real delete, stretches included (GDPR minimisation). False when it was already gone. */
export async function deleteAbsence(db: PrismaClient, id: string): Promise<boolean> {
  const { count } = await db.absence.deleteMany({ where: { id } });
  return count === 1;
}

/** Whether every person named in the stretches exists, whatever their House (design D4). */
export async function coverPeopleExist(db: PrismaClient, covers: readonly Cover[]): Promise<boolean> {
  const ids = [...new Set(covers.flatMap((cover) => cover.personId ?? []))];
  return ids.length === 0 || (await db.person.count({ where: { id: { in: ids } } })) === ids.length;
}
