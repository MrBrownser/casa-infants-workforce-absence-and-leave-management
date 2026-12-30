'use server';

import { revalidatePath } from 'next/cache';
import type { ActionFailure, ActionResult } from '@/lib/action-result';
import { requireDirector } from '@/lib/auth';
import { isHouseSlug, type HouseSlug } from '@/lib/houses';
import { prisma } from '@/lib/prisma';
import { belongsTo } from '@/lib/team';
import { addVacationSchema, updateVacationSchema, vacationIdSchema } from '@/lib/vacation-schemas';
import { rangeError, type VacationPeriod } from '@/lib/vacations';
import { findPerson } from '@/server/people-store';
import * as store from '@/server/vacations-store';

// Vacation writes (SPEC-006). Server Functions are reachable by direct POST, so
// each one checks the director, validates the House from the route, re-parses
// its input and checks the person belongs here. Coincidences and FASI's period
// rules only warn, on the page: they never stop a write.

const INVALID = "No s'ha pogut desar: revisa les dades.";
const NOT_HERE = "Aquesta persona no és d'aquesta casa.";
const GONE = 'Aquestes vacances ja no existeixen.';
const ACCEPTED_FIXED = "Aquestes vacances ja estan acceptades: torna-les a pendents per canviar-ne les dates.";

const fail = (message: string): ActionFailure => ({ ok: false, message });

async function belongsHere(house: HouseSlug, personId: string): Promise<boolean> {
  const person = await findPerson(prisma, personId);
  return person !== null && belongsTo(person, house);
}

/** Saldos shows the accepted days, and Absències warns about them; both Houses show shared people. */
function revalidate() {
  revalidatePath('/[house]/vacances', 'page');
  revalidatePath('/[house]/saldos', 'page');
  revalidatePath('/[house]/absencies', 'page');
}

/** A new request, or "Desfés" after a delete. */
export async function addVacationAction(houseSlug: string, input: unknown): Promise<ActionResult<{ id: string }>> {
  await requireDirector();
  if (!isHouseSlug(houseSlug)) return fail(INVALID);
  const parsed = addVacationSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? INVALID);
  if (!(await belongsHere(houseSlug, parsed.data.personId))) return fail(NOT_HERE);
  const id = await store.createVacation(prisma, parsed.data);
  revalidate();
  return { ok: true, data: { id } };
}

/** New dates, accept, or back to requested. Returns the period as it was, for "Desfés". */
export async function updateVacationAction(houseSlug: string, input: unknown): Promise<ActionResult<{ before: VacationPeriod }>> {
  await requireDirector();
  if (!isHouseSlug(houseSlug)) return fail(INVALID);
  const parsed = updateVacationSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? INVALID);
  const { periodId, ...next } = parsed.data;
  const before = await store.findVacation(prisma, periodId);
  if (!before) return fail(GONE);
  if (!(await belongsHere(houseSlug, before.personId))) return fail(NOT_HERE);
  const error = rangeError(before.year, next);
  if (error) return fail(error);
  if (!(await store.updateVacation(prisma, periodId, next))) return fail(before.status === 'accepted' ? ACCEPTED_FIXED : GONE);
  revalidate();
  return { ok: true, data: { before } };
}

export async function deleteVacationAction(houseSlug: string, input: unknown): Promise<ActionResult<{ removed: VacationPeriod }>> {
  await requireDirector();
  if (!isHouseSlug(houseSlug)) return fail(INVALID);
  const parsed = vacationIdSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? INVALID);
  const removed = await store.findVacation(prisma, parsed.data.periodId);
  if (!removed) return fail(GONE);
  if (!(await belongsHere(houseSlug, removed.personId))) return fail(NOT_HERE);
  if (!(await store.deleteVacation(prisma, removed.id))) return fail(GONE);
  revalidate();
  return { ok: true, data: { removed } };
}
