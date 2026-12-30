'use server';

import { revalidatePath } from 'next/cache';
import { absenceIdSchema, addAbsenceSchema } from '@/lib/absence-schemas';
import type { Absence } from '@/lib/absences';
import type { ActionFailure, ActionResult } from '@/lib/action-result';
import { requireDirector } from '@/lib/auth';
import { isHouseSlug, type HouseSlug } from '@/lib/houses';
import { prisma } from '@/lib/prisma';
import { belongsTo } from '@/lib/team';
import * as store from '@/server/absences-store';
import { findPerson } from '@/server/people-store';

// Absence writes. Server Functions are reachable by direct POST, so each one
// checks the director, validates the House from the route, re-parses its input
// and checks the absent person belongs here. Rules only warn, on the page.

const INVALID = "No s'ha pogut desar: revisa les dades.";
const NOT_HERE = "Aquesta persona no és d'aquesta casa.";
const GONE = 'Aquesta absència ja no existeix.';

const fail = (message: string): ActionFailure => ({ ok: false, message });

async function belongsHere(house: HouseSlug, personId: string): Promise<boolean> {
  const person = await findPerson(prisma, personId);
  return person !== null && belongsTo(person, house);
}

/** Vacances warns about absences too; both Houses show shared people. */
function revalidate() {
  revalidatePath('/[house]/absencies', 'page');
  revalidatePath('/[house]/vacances', 'page');
}

/** A new absence, or "Desfés" after a delete. */
export async function addAbsenceAction(houseSlug: string, input: unknown): Promise<ActionResult<{ id: string }>> {
  await requireDirector();
  if (!isHouseSlug(houseSlug)) return fail(INVALID);
  const parsed = addAbsenceSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? INVALID);
  if (!(await belongsHere(houseSlug, parsed.data.personId))) return fail(NOT_HERE);
  if (!(await store.coverPeopleExist(prisma, parsed.data.covers))) return fail(INVALID);
  const id = await store.createAbsence(prisma, parsed.data);
  revalidate();
  return { ok: true, data: { id } };
}

/** Replaces the absence and its cover; the person never changes. Returns it as it was, for "Desfés". */
export async function updateAbsenceAction(houseSlug: string, absenceId: unknown, input: unknown): Promise<ActionResult<{ before: Absence }>> {
  await requireDirector();
  if (!isHouseSlug(houseSlug)) return fail(INVALID);
  const id = absenceIdSchema.safeParse({ absenceId });
  if (!id.success) return fail(GONE);
  const parsed = addAbsenceSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? INVALID);
  const before = await store.findAbsence(prisma, id.data.absenceId);
  if (!before) return fail(GONE);
  if (!(await belongsHere(houseSlug, before.personId))) return fail(NOT_HERE);
  if (parsed.data.personId !== before.personId) return fail(INVALID);
  if (!(await store.coverPeopleExist(prisma, parsed.data.covers))) return fail(INVALID);
  if (!(await store.updateAbsence(prisma, before.id, parsed.data))) return fail(GONE);
  revalidate();
  return { ok: true, data: { before } };
}

export async function deleteAbsenceAction(houseSlug: string, input: unknown): Promise<ActionResult<{ removed: Absence }>> {
  await requireDirector();
  if (!isHouseSlug(houseSlug)) return fail(INVALID);
  const parsed = absenceIdSchema.safeParse(input);
  if (!parsed.success) return fail(GONE);
  const removed = await store.findAbsence(prisma, parsed.data.absenceId);
  if (!removed) return fail(GONE);
  if (!(await belongsHere(houseSlug, removed.personId))) return fail(NOT_HERE);
  if (!(await store.deleteAbsence(prisma, removed.id))) return fail(GONE);
  revalidate();
  return { ok: true, data: { removed } };
}
