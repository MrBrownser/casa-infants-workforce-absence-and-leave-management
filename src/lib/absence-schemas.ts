// src/lib/absence-schemas.ts
// Schemas of the absence form, re-parsed by the Server Functions. Dates travel
// as the form's dd/mm/aaaa text. Messages are Catalan UI copy.
import { z } from 'zod';
import { ABSENCE_KINDS } from './absence-kinds';
import { absenceRangeError, clipCovers, type Absence, type AbsenceInput, type Cover } from './absences';
import { DATE_MESSAGE } from './ap-schemas';
import { formatDateDdMmYyyy, parseDateDdMmYyyy, type IsoDate } from './dates';
import { findPermitType } from './permits';

/** The choice of the form for someone who is not in the list. */
export const OTHER_PERSON = 'other';
export const COVER_NAME_MAX = 80;

const MIN_DATE: IsoDate = '2000-01-01';
const MAX_DATE: IsoDate = '2100-12-31';

function parseDay(value: string): IsoDate | null {
  const parsed = parseDateDdMmYyyy(value);
  return parsed && parsed >= MIN_DATE && parsed <= MAX_DATE ? parsed : null;
}

const date = z.string().transform((value, ctx) => {
  const parsed = parseDay(value);
  if (!parsed) {
    ctx.addIssue({ code: 'custom', message: DATE_MESSAGE });
    return z.NEVER;
  }
  return parsed;
});

/** Empty means no last day. */
const optionalDate = z.string().transform((value, ctx) => {
  if (value.trim() === '') return null;
  const parsed = parseDay(value);
  if (!parsed) {
    ctx.addIssue({ code: 'custom', message: DATE_MESSAGE });
    return z.NEVER;
  }
  return parsed;
});

const cover = z
  .object({
    /** A person's id, OTHER_PERSON with a name, or empty while nobody is chosen. */
    who: z.union([z.uuid(), z.literal(OTHER_PERSON), z.literal('')], 'Tria qui cobreix o treu el tram.'),
    name: z.string().trim().max(COVER_NAME_MAX, `Com a màxim ${COVER_NAME_MAX} lletres.`),
    startsOn: date,
    /** Empty: until the absence ends. */
    endsOn: optionalDate,
  })
  .transform(({ who, name, startsOn, endsOn }, ctx): Cover => {
    if (who === '') ctx.addIssue({ code: 'custom', path: ['who'], message: 'Tria qui cobreix o treu el tram.' });
    if (who === OTHER_PERSON && name === '') ctx.addIssue({ code: 'custom', path: ['name'], message: 'Escriu el nom.' });
    if (endsOn !== null && endsOn < startsOn) ctx.addIssue({ code: 'custom', path: ['endsOn'], message: "L'últim dia no pot ser abans del primer." });
    return who === OTHER_PERSON || who === '' ? { personId: null, name, startsOn, endsOn } : { personId: who, name: null, startsOn, endsOn };
  });

const fields = z.object({
  personId: z.uuid('Tria una persona.'),
  kind: z.enum(ABSENCE_KINDS),
  permitType: z.string(),
  startsOn: date,
  endsOn: z.string(),
  openEnded: z.boolean(),
  coverNotNeeded: z.boolean(),
  covers: z.array(cover).max(50),
});

function toAbsence(value: z.output<typeof fields>, ctx: z.RefinementCtx): AbsenceInput {
  const { personId, kind, startsOn, coverNotNeeded } = value;
  // A sick leave never carries a type (GDPR Art. 9); the database refuses it too.
  if (kind === 'sick' && value.permitType !== '') ctx.addIssue({ code: 'custom', path: ['permitType'], message: 'Una baixa no porta tipus.' });
  if (kind === 'permit' && !findPermitType(value.permitType)) ctx.addIssue({ code: 'custom', path: ['permitType'], message: 'Tria el tipus de permís.' });

  value.covers.forEach((stretch, i) => {
    if (stretch.personId === personId) ctx.addIssue({ code: 'custom', path: ['covers', i, 'who'], message: 'Tria una altra persona: aquesta és fora.' });
  });

  const endsOn = value.openEnded ? null : parseDay(value.endsOn);
  if (!value.openEnded && endsOn === null) ctx.addIssue({ code: 'custom', path: ['endsOn'], message: DATE_MESSAGE });
  const error = absenceRangeError({ startsOn, endsOn });
  if (error) ctx.addIssue({ code: 'custom', path: ['endsOn'], message: error });
  return {
    personId,
    kind,
    permitType: kind === 'permit' ? value.permitType : null,
    startsOn,
    endsOn,
    coverNotNeeded,
    covers: coverNotNeeded ? [] : clipCovers({ startsOn, endsOn }, value.covers),
  };
}

/** A new absence, or a deleted one sent back by "Desfés". */
export const addAbsenceSchema = z
  .custom<z.input<typeof fields>>()
  // The form hides the stretches when no cover is needed: an unfinished one must not stop the save.
  .transform((value) => (value?.coverNotNeeded === true ? { ...value, covers: [] } : value))
  .pipe(fields)
  .transform(toAbsence);
export type AbsenceFormInput = z.input<typeof addAbsenceSchema>;

const toText = (day: IsoDate | null) => (day ? formatDateDdMmYyyy(day) : '');

/** A stored absence as the form and the Server Functions take it, also to undo a change. */
export function toFormInput({ personId, kind, permitType, startsOn, endsOn, coverNotNeeded, covers }: Absence): AbsenceFormInput {
  return {
    personId,
    kind,
    permitType: permitType ?? '',
    startsOn: toText(startsOn),
    endsOn: toText(endsOn),
    openEnded: endsOn === null,
    coverNotNeeded,
    covers: covers.map((stretch) => ({
      who: stretch.personId ?? OTHER_PERSON,
      name: stretch.name ?? '',
      startsOn: toText(stretch.startsOn),
      endsOn: toText(stretch.endsOn),
    })),
  };
}

export const absenceIdSchema = z.object({ absenceId: z.uuid('Aquesta absència ja no existeix.') });
