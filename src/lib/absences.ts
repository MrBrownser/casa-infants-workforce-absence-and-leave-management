// src/lib/absences.ts
// Permits and sick leave: who covers and which days nobody does, the form's
// live check, and the Absències view. Pure functions shared by the page, the
// form and the server. Rules only warn: the director decides.
import {
  countAbsence,
  countedEnd,
  openRangeText,
  overlapOf,
  sharedAbsenceText,
  type AbsenceKind,
  type AwayRecord,
  type OpenRange,
} from './absence-kinds';
import { addDays, daysBetween, formatDateDdMmYyyy, isIsoDate, weekdayOf, type IsoDate } from './dates';
import type { HouseSlug } from './houses';
import { MARRIAGE, countIn, findPermitType, permitLimit, type DayUnit } from './permits';
import { ROLE_LABELS, findPost, type RoleCode } from './posts';
import { belongsTo, type PersonRecord } from './team';
import { areIncompatible, formatDays } from './vacations';

/** A stretch of days someone covers: a person of the team, or a typed name. */
export type Cover = OpenRange & { personId: string | null; name: string | null };

/** With the name to show, and whether that person is still on the team (always true for a typed name). */
export type NamedCover = Cover & { label: string; active: boolean };

export type AbsenceInput<C extends Cover = Cover> = OpenRange & {
  personId: string;
  kind: AbsenceKind;
  /** A key of PERMIT_TYPES; always null on a sick leave. */
  permitType: string | null;
  coverNotNeeded: boolean;
  covers: C[];
};

export type Absence = AbsenceInput<NamedCover> & { id: string };

// ── Who covers ───────────────────────────────────────────────────────────────

/** Stretches never go past the absence (design D4); those outside it are dropped. */
export function clipCovers<C extends OpenRange>(absence: OpenRange, covers: readonly C[]): C[] {
  return covers.flatMap((cover) => {
    const range = overlapOf(absence, cover);
    return range ? [{ ...cover, ...range }] : [];
  });
}

/** The days of an absence nobody covers. A null end means until the person is back. */
export function coverGaps(absence: OpenRange, covers: readonly OpenRange[]): OpenRange[] {
  const gaps: OpenRange[] = [];
  let next = absence.startsOn;
  for (const cover of clipCovers(absence, covers).sort((a, b) => a.startsOn.localeCompare(b.startsOn))) {
    if (cover.startsOn > next) gaps.push({ startsOn: next, endsOn: addDays(cover.startsOn, -1) });
    if (cover.endsOn === null) return gaps;
    if (cover.endsOn >= next) next = addDays(cover.endsOn, 1);
  }
  if (absence.endsOn === null || next <= absence.endsOn) gaps.push({ startsOn: next, endsOn: absence.endsOn });
  return gaps;
}

/** Days a person who covers cannot be counted on; `left` when they are no longer on the team. */
export type Unavailable = OpenRange & { personId: string; left: boolean };

/** The parts of each stretch when whoever covers is really there (design D4). */
export function standingCovers<C extends OpenRange & { personId: string | null }>(covers: readonly C[], unavailable: readonly Unavailable[]): C[] {
  return covers.flatMap((cover) =>
    coverGaps(
      cover,
      unavailable.filter((u) => u.personId === cover.personId),
    ).map((range) => ({ ...cover, ...range })),
  );
}

/** "falta cobrir del 17/05 al 24/05 (8 dies)", "falta cobrir des del 08/04". */
export function gapText(gap: OpenRange): string {
  return `falta cobrir ${openRangeText(gap)}${gap.endsOn ? ` (${formatDays(daysBetween(gap.startsOn, gap.endsOn) + 1)})` : ''}`;
}

// ── View ─────────────────────────────────────────────────────────────────────

export type AbsencePerson = { person: PersonRecord; roleCode: RoleCode | null; postLabel: string };

/**
 * `covered` is who is really there, and `gaps` the rest. When no cover is needed,
 * the absence is over or the person has left, there are no gaps and `covered` is
 * what was recorded.
 */
export type AbsenceRow = AbsencePerson & { absence: Absence; covered: NamedCover[]; gaps: OpenRange[] };

export type VacationRange = { personId: string; startsOn: IsoDate; endsOn: IsoDate; accepted: boolean };

/** A stretch seen from whoever covers it. */
export type Covering = OpenRange & { absenceId: string; personId: string; absentName: string };

export type AbsencesView = {
  today: IsoDate;
  /** Active people, for the form. */
  people: AbsencePerson[];
  now: AbsenceRow[];
  next: AbsenceRow[];
  past: AbsenceRow[];
  uncovered: { row: AbsenceRow; gap: OpenRange }[];
  vacations: VacationRange[];
  /** Absences of people who cover here but belong to the other House. */
  awayElsewhere: AwayRecord[];
  /** Every stretch covered by someone, here or in the other House. */
  covering: Covering[];
  unavailable: Unavailable[];
};

function describe(person: PersonRecord): AbsencePerson {
  const post = findPost(person.house, person.postKey);
  return { person, roleCode: post?.roleCode ?? null, postLabel: post ? ROLE_LABELS[post.roleCode] : person.postKey };
}

/** The absences of a House and of the shared posts, in the three groups of the page. */
export function buildAbsencesView(input: {
  house: HouseSlug;
  today: IsoDate;
  people: readonly PersonRecord[];
  absences: readonly Absence[];
  /** Of these people, and of whoever else covers here. */
  vacations: readonly VacationRange[];
  awayElsewhere: readonly AwayRecord[];
  /** What these people cover in the other House. */
  coveringElsewhere: readonly Covering[];
}): AbsencesView {
  const { today } = input;
  const everyone = input.people
    .filter((person) => belongsTo(person, input.house))
    .sort((a, b) => a.fullName.localeCompare(b.fullName, 'ca'))
    .map(describe);
  const byId = new Map(everyone.map((p) => [p.person.id, p]));
  const isOver = ({ endsOn }: OpenRange) => endsOn !== null && endsOn < today;

  // Requested vacations may still change, so only accepted ones leave days uncovered.
  const unavailable: Unavailable[] = [
    // The real last day, not the 30 days of coincidences: with no return date, nobody can count on them.
    ...[...input.absences, ...input.awayElsewhere].map(({ personId, startsOn, endsOn }) => ({ personId, startsOn, endsOn, left: false })),
    ...input.vacations.filter((v) => v.accepted).map(({ personId, startsOn, endsOn }) => ({ personId, startsOn, endsOn, left: false })),
    // Nobody records when a person left: what they covered before today stands.
    ...[...new Set(input.absences.flatMap((a) => a.covers.flatMap((c) => (c.personId && !c.active ? c.personId : []))))].map((personId) => ({
      personId,
      startsOn: today,
      endsOn: null,
      left: true,
    })),
  ];

  const rows = input.absences
    .flatMap((absence): AbsenceRow[] => {
      const own = byId.get(absence.personId);
      if (!own) return [];
      const settled = absence.coverNotNeeded || !own.person.active || isOver(absence);
      if (settled) return [{ ...own, absence, covered: absence.covers, gaps: [] }];
      const covered = standingCovers(absence.covers, unavailable);
      return [{ ...own, absence, covered, gaps: coverGaps(absence, covered) }];
    })
    .sort((a, b) => a.absence.startsOn.localeCompare(b.absence.startsOn));
  const isPast = (row: AbsenceRow) => !row.person.active || isOver(row.absence);

  return {
    today,
    people: everyone.filter((p) => p.person.active),
    now: rows.filter((row) => !isPast(row) && row.absence.startsOn <= today),
    next: rows.filter((row) => !isPast(row) && row.absence.startsOn > today),
    past: rows.filter(isPast).reverse(),
    uncovered: rows
      .flatMap((row) => row.gaps.filter((gap) => !isOver(gap)).map((gap) => ({ row, gap })))
      .sort((a, b) => a.gap.startsOn.localeCompare(b.gap.startsOn)),
    vacations: [...input.vacations],
    awayElsewhere: [...input.awayElsewhere],
    covering: [
      ...rows
        .filter((row) => row.person.active)
        .flatMap(({ absence, person }) =>
          absence.covers.flatMap(({ personId, startsOn, endsOn }) =>
            personId ? [{ absenceId: absence.id, personId, absentName: person.fullName, startsOn, endsOn }] : [],
          ),
        ),
      ...input.coveringElsewhere,
    ],
    unavailable,
  };
}

const rowsOf = (view: AbsencesView) => [...view.now, ...view.next, ...view.past];

// ── Live check of the form ───────────────────────────────────────────────────

/** Dates that make no sense are the only thing that stops a save. */
export function absenceRangeError({ startsOn, endsOn }: OpenRange): string | null {
  return endsOn !== null && endsOn < startsOn ? "L'últim dia no pot ser abans del primer." : null;
}

const UNIT_LABELS: Record<DayUnit, string> = { natural: 'dies naturals', working: 'dies laborables', week: 'setmanes' };
const WEEKDAYS = ['dilluns', 'dimarts', 'dimecres', 'dijous', 'divendres', 'dissabte', 'diumenge'];
/** Their working days are not Monday to Friday, and the schedules in posts.ts are provisional. */
const SHIFT_ROLES: readonly (RoleCode | null)[] = ['EN', 'ECS', 'CT'];

const decimal = (value: number) => String(Math.round(value * 10) / 10).replace('.', ',');

/** The same day a year later; 28 February for the 29th. */
function yearAfter(date: IsoDate): IsoDate {
  const next = `${Number(date.slice(0, 4)) + 1}${date.slice(4)}`;
  return isIsoDate(next) ? next : `${next.slice(0, 8)}28`;
}

export type AbsenceDraft = OpenRange & {
  /** Null for a new absence. */
  id: string | null;
  personId: string;
  kind: AbsenceKind;
  permitType: string | null;
  /** Only used here: never sent nor saved. */
  registeredOn: IsoDate | null;
};

export type AbsenceCheck = { error: string | null; notices: string[]; summary: string | null };

function permitNotices(view: AbsencesView, draft: AbsenceDraft, roleCode: RoleCode | null): string[] {
  const type = findPermitType(draft.permitType);
  if (!type) return [];
  const notices: string[] = [];
  const limit = permitLimit(type);

  if (type.length && limit !== null) {
    const { unit } = type.length;
    // Marriage days split in blocks add up; another illness or death is another permit.
    const others =
      type.key === MARRIAGE
        ? rowsOf(view)
            .map((row) => row.absence)
            .filter((a) => a.id !== draft.id && a.personId === draft.personId && a.permitType === MARRIAGE)
            .filter((a) => a.startsOn < yearAfter(draft.startsOn) && draft.startsOn < yearAfter(a.startsOn))
        : [];
    // A permit with no last day has no days to add up yet, but it still is another one.
    const before = others.reduce((sum, a) => sum + (a.endsOn ? countIn(unit, a.startsOn, a.endsOn) : 0), 0);
    const length = draft.endsOn ? countIn(unit, draft.startsOn, draft.endsOn) : 0;
    const tooLong = length > 0 && before + length > limit;
    if (tooLong) {
      notices.push(
        before > 0
          ? `Ja en té ${before} apuntats: amb aquests en serien ${before + length}, i el permís és de ${limit} ${UNIT_LABELS[unit]}.`
          : `Són ${decimal(length)} ${UNIT_LABELS[unit]} i el permís és de ${limit}.`,
      );
    }
    if (others.length > 0 && !(tooLong && before > 0)) {
      notices.push(`${before > 0 ? `Ja en té ${before} apuntats` : 'Ja en té un altre apuntat'}. El permís es fa seguit, si no heu acordat partir-lo.`);
    }
  }

  if (type.key === MARRIAGE && draft.registeredOn) {
    const lastDay = yearAfter(draft.registeredOn);
    if (draft.startsOn < draft.registeredOn) notices.push(`Comença abans de la data del registre (${formatDateDdMmYyyy(draft.registeredOn)}).`);
    if ((draft.endsOn ?? draft.startsOn) > lastDay) {
      notices.push(`Passa de l'any des del registre: es pot fer fins al ${formatDateDdMmYyyy(lastDay)}.`);
    }
  }
  if (type.length?.unit === 'working' && SHIFT_ROLES.includes(roleCode)) {
    notices.push("Els dies laborables es compten de dilluns a divendres. Revisa l'últim dia segons el seu torn.");
  }
  return notices;
}

type Away = { personId: string; text: string };

/**
 * Everything recorded on the days of `range`, except the absence being edited.
 * For coincidences, anything with no last day counts 30 days (design D5); for
 * who covers, it has no end, as in `unavailable`.
 */
function awayDuring(view: AbsencesView, range: OpenRange, exceptId: string | null, purpose: 'coincidence' | 'cover'): Away[] {
  const forCover = purpose === 'cover';
  const counted = forCover ? range : { startsOn: range.startsOn, endsOn: countedEnd(range, view.today) };
  const textOf = (record: AwayRecord) => sharedAbsenceText(forCover ? record : countAbsence(record, view.today), counted);
  const absences = rowsOf(view).flatMap(({ absence, person }): Away[] => {
    if (absence.id === exceptId || !person.active) return [];
    const text = textOf(absence);
    return text ? [{ personId: absence.personId, text }] : [];
  });
  const elsewhere = view.awayElsewhere.flatMap((record): Away[] => {
    const text = textOf(record);
    return text ? [{ personId: record.personId, text }] : [];
  });
  const vacations = view.vacations.flatMap((vacation): Away[] => {
    const overlap = overlapOf(vacation, counted);
    return overlap ? [{ personId: vacation.personId, text: `vacances ${openRangeText(overlap)}` }] : [];
  });
  return [...absences, ...elsewhere, ...vacations];
}

/** "Roger Beltrán del 10/05 al 16/05" for each stretch this person covers in `range`. */
function coveredBy(view: AbsencesView, personId: string, range: OpenRange, exceptId: string | null): string[] {
  return view.covering.flatMap((stretch) => {
    const overlap = stretch.personId === personId && stretch.absenceId !== exceptId ? overlapOf(stretch, range) : null;
    return overlap ? [`${stretch.absentName} ${openRangeText(overlap)}`] : [];
  });
}

export function checkAbsence(view: AbsencesView, draft: AbsenceDraft): AbsenceCheck {
  const error = absenceRangeError(draft);
  if (error) return { error, notices: [], summary: null };
  const own = view.people.find((p) => p.person.id === draft.personId);
  const notices = draft.kind === 'permit' ? permitNotices(view, draft, own?.roleCode ?? null) : [];

  if (own) {
    const away = awayDuring(view, draft, draft.id, 'coincidence');
    const incompatible: string[] = [];
    const others: string[] = [];
    for (const { personId, text } of away) {
      if (personId === draft.personId) {
        notices.push(`Ja té ${text}.`);
        continue;
      }
      const other = view.people.find((p) => p.person.id === personId);
      if (!other) continue;
      const line = `Coincideix amb ${other.person.fullName} (${other.postLabel}), ${text}`;
      if (areIncompatible(own.roleCode, other.roleCode)) incompatible.push(`${line}: aquests llocs no haurien de coincidir.`);
      else others.push(`${line}.`);
    }
    const covering = coveredBy(view, draft.personId, draft, draft.id).map((text) => `Cobreix ${text}: caldrà que ho faci algú altre.`);
    notices.push(...covering, ...incompatible, ...others);
  }
  return { error: null, notices, summary: summaryOf(draft) };
}

function summaryOf({ startsOn, endsOn, kind, permitType }: AbsenceDraft): string | null {
  if (!endsOn) return null;
  const total = formatDays(daysBetween(startsOn, endsOn) + 1);
  const lastDay = `L'últim dia és ${WEEKDAYS[weekdayOf(endsOn)]}.`;
  if (kind === 'sick' || findPermitType(permitType)?.length?.unit !== 'working') return `${total}. ${lastDay}`;
  const working = countIn('working', startsOn, endsOn);
  return `${working} ${working === 1 ? 'dia laborable' : 'dies laborables'}, ${total} en total. ${lastDay}`;
}

/** Warnings of one stretch in the form: its dates, and whether that person is free. */
export function coverNotices(view: AbsencesView, draft: OpenRange & { id: string | null }, cover: OpenRange & { personId: string | null }): string[] {
  const [clipped] = clipCovers(draft, [cover]);
  if (!clipped) return ["Aquests dies queden fora de l'absència: no es desaran."];
  const notices: string[] = [];
  if (cover.startsOn !== clipped.startsOn || (cover.endsOn !== null && cover.endsOn !== clipped.endsOn)) {
    notices.push(`Es desarà ${openRangeText(clipped)}, els dies de l'absència.`);
  }
  const { personId } = cover;
  if (!personId) return notices;
  if (view.unavailable.some((u) => u.left && u.personId === personId && overlapOf(u, clipped))) {
    notices.push("Ja no és a l'equip: aquests dies falten per cobrir.");
  }
  for (const away of awayDuring(view, clipped, draft.id, 'cover')) {
    if (away.personId === personId) notices.push(`També és fora: ${away.text}.`);
  }
  notices.push(...coveredBy(view, personId, clipped, draft.id).map((text) => `Ja cobreix ${text}.`));
  return notices;
}
