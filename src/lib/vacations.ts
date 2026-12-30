// src/lib/vacations.ts
// Vacation periods of one year (SPEC-006): coincidences between people, FASI's
// period rules and the Vacances view. Pure functions shared by the page and the
// form. Rules only warn: the director decides (her request, December 2026).
import { countAbsence, openRangeText, overlapOf, sharedAbsenceText, type AwayRecord, type CountedAbsence } from './absence-kinds';
import { apDateWindow } from './balances';
import { addDays, daysBetween, formatDateDdMmYyyy, weekdayOf, type IsoDate } from './dates';
import type { HouseSlug } from './houses';
import { ROLE_LABELS, findPost, type RoleCode } from './posts';
import { VACATION_RULES, defaultOpeningBalances, type OpeningBalances } from './rules';
import { belongsTo, type PersonRecord } from './team';

export const VACATION_STATUSES = ['requested', 'accepted'] as const;
export type VacationStatus = (typeof VACATION_STATUSES)[number];

export const VACATION_STATUS_LABELS: Record<VacationStatus, string> = { requested: 'demanada', accepted: 'acceptada' };

/** Both days included. `year` is the entitlement it uses up. */
export type VacationPeriod = {
  id: string;
  personId: string;
  year: number;
  startsOn: IsoDate;
  endsOn: IsoDate;
  status: VacationStatus;
};

type Range = { startsOn: IsoDate; endsOn: IsoDate };

export function periodDays({ startsOn, endsOn }: Range): number {
  return daysBetween(startsOn, endsOn) + 1;
}

const sumDays = (periods: readonly Range[]) => periods.reduce((sum, period) => sum + periodDays(period), 0);

/** Same window as APs: AA days can be taken until 31 January of the next year (director, #7). */
export const vacationWindow = apDateWindow;

export function formatDays(days: number): string {
  return `${days} ${days === 1 ? 'dia' : 'dies'}`;
}

/** "2 setmanes (14 dies)", "10 dies". */
export function formatLength(days: number): string {
  if (days === 0 || days % 7 !== 0) return formatDays(days);
  const weeks = days / 7;
  return `${weeks} ${weeks === 1 ? 'setmana' : 'setmanes'} (${formatDays(days)})`;
}

/** "del 01/08 al 14/08", "el 01/08": dates inside a sentence. */
export const rangeText: (range: Range) => string = openRangeText;

/**
 * Posts of one House that should not be on vacation at once (director's answer
 * in #7, which takes precedence over the table of FPOL32 §3).
 */
const INCOMPATIBLE: readonly (readonly [RoleCode, RoleCode])[] = [
  ['EN', 'EN'],
  ['TFM', 'TFT'],
  ['ET', 'TFT'],
];

export function areIncompatible(a: RoleCode | null, b: RoleCode | null): boolean {
  return INCOMPATIBLE.some(([x, y]) => (a === x && b === y) || (a === y && b === x));
}

export type VacationPerson = {
  person: PersonRecord;
  roleCode: RoleCode | null;
  postLabel: string;
  /** Vacation days of the year plus AA. */
  entitledDays: number;
  carriedDays: number;
  periods: VacationPeriod[];
  /** Permits and sick leave; without the type of a permit. */
  absences: CountedAbsence[];
};

/** FASI's period rules for all the periods of a person. The AA days allow one extra block. */
export function ruleNotices(periods: readonly Range[], { entitledDays, carriedDays }: { entitledDays: number; carriedDays: number }): string[] {
  const { minPeriodDays, maxPeriods } = VACATION_RULES;
  const lengths = periods.map(periodDays);
  const extra = carriedDays > 0 ? 1 : 0;
  const notices: string[] = [];
  if (lengths.some((days) => days < minPeriodDays)) {
    notices.push(`Té un període de menys de ${minPeriodDays} dies: el mínim són ${minPeriodDays} dies seguits.`);
  }
  if (lengths.length > maxPeriods + extra) {
    notices.push(`Té ${lengths.length} períodes: el màxim són ${maxPeriods}${extra ? ', més un pels dies AA' : ''}.`);
  }
  // Two periods can be split freely (FPOL32 §4); more go in blocks of 7 plus one remainder.
  if (lengths.length > 2 + extra && lengths.filter((days) => days % 7 !== 0).length > 1 + extra) {
    notices.push('Amb més de dos períodes han de ser de 7, 14 o 21 dies; només un pot ser diferent, el que completa els dies.');
  }
  const over = sumDays(periods) - entitledDays;
  if (over > 0) notices.push(`Té ${formatDays(over)} més dels ${entitledDays} que li toquen.`);
  if (periods.some((a, i) => periods.some((b, j) => j > i && overlapOf(a, b)))) {
    notices.push('Té dos períodes que se solapen: els dies repetits compten dues vegades.');
  }
  return notices;
}

/** The person's own absences during `range`, then everyone else off, incompatible posts first. */
export function coincidences(people: readonly VacationPerson[], personId: string, range: Range): string[] {
  const own = people.find((p) => p.person.id === personId);
  const ownAbsences = (own?.absences ?? []).flatMap((absence) => sharedAbsenceText(absence, range) ?? []);
  const incompatible: string[] = [];
  const others: string[] = [];
  for (const other of people) {
    if (other.person.id === personId) continue;
    const periods = other.periods.flatMap((period) => {
      const overlap = overlapOf(range, period);
      return overlap ? [` ${openRangeText(overlap)}`] : [];
    });
    const absences = other.absences.flatMap((absence) => {
      const shared = sharedAbsenceText(absence, range);
      return shared ? [`, ${shared}`] : [];
    });
    for (const dates of [...periods, ...absences]) {
      const text = `Coincideix amb ${other.person.fullName} (${other.postLabel})${dates}`;
      if (own && areIncompatible(own.roleCode, other.roleCode)) incompatible.push(`${text}: aquests llocs no haurien de coincidir.`);
      else others.push(`${text}.`);
    }
  }
  return [...ownAbsences.map((text) => `Aquests dies ja té ${text}.`), ...incompatible, ...others];
}

export type PeriodCheck = { error: string | null; notices: string[]; summary: string | null };

/** Dates that make no sense are the only thing that stops a save. */
export function rangeError(year: number, { startsOn, endsOn }: Range): string | null {
  if (endsOn < startsOn) return "L'últim dia no pot ser abans del primer.";
  const { first, last } = vacationWindow(year);
  if (startsOn < first || endsOn > last) return `Les dates han de ser entre el ${formatDateDdMmYyyy(first)} i el ${formatDateDdMmYyyy(last)}.`;
  return null;
}

/** The form's live check of a new period, or of an existing one (`periodId`) with other dates. */
export function checkPeriod(
  people: readonly VacationPerson[],
  { personId, periodId, year, ...range }: Range & { personId: string; periodId: string | null; year: number },
): PeriodCheck {
  const error = rangeError(year, range);
  if (error) return { error, notices: [], summary: null };
  const own = people.find((p) => p.person.id === personId);
  const days = periodDays(range);
  if (!own) return { error: null, notices: [], summary: formatLength(days) };
  const all = [...own.periods.filter((period) => period.id !== periodId), range];
  const left = own.entitledDays - sumDays(all);
  const tail = left === 0 ? 'tots els que li toquen' : left > 0 ? `en queden ${left} per demanar` : `${-left} més dels que li toquen`;
  return {
    error: null,
    notices: [...coincidences(people, personId, range), ...ruleNotices(all, own)],
    summary: `${formatLength(days)}. En total en tindria ${sumDays(all)} de ${own.entitledDays}: ${tail}.`,
  };
}

export type VacationRow = Omit<VacationPerson, 'periods'> & {
  periods: (VacationPeriod & { days: number; coincidences: string[] })[];
  requestedDays: number;
  acceptedDays: number;
  /** Entitlement minus every period, requested or accepted; negative when over. */
  leftDays: number;
  notices: string[];
};

/** `open` while a request of that week still waits for a decision. */
export type VacationWeek = { startsOn: IsoDate; endsOn: IsoDate; maxOff: number; names: string[]; coincidence: 'open' | 'decided' | null };

export type VacationsView = {
  year: number;
  rows: VacationRow[];
  weeks: VacationWeek[];
  pending: number;
  coincidenceWeeks: number;
  peopleWithDaysLeft: number;
};

function buildWeeks(year: number, rows: readonly VacationRow[]): VacationWeek[] {
  const { first, last } = vacationWindow(year);
  const weeks: VacationWeek[] = [];
  for (let monday = addDays(first, -weekdayOf(first)); monday <= last; monday = addDays(monday, 7)) {
    const week: VacationWeek = { startsOn: monday, endsOn: addDays(monday, 6), maxOff: 0, names: [], coincidence: null };
    const names = new Set<string>();
    for (let i = 0; i < 7; i += 1) {
      const day = addDays(monday, i);
      const isOn = (range: Range) => range.startsOn <= day && day <= range.endsOn;
      const off = rows.flatMap((row) => {
        const periods = row.periods.filter(isOn);
        if (periods.length === 0 && !row.absences.some(isOn)) return [];
        return [{ name: row.person.fullName, onVacation: periods.length > 0, requested: periods.some((p) => p.status === 'requested') }];
      });
      off.forEach(({ name }) => names.add(name));
      week.maxOff = Math.max(week.maxOff, off.length);
      // Absences alone are not for Vacances to decide: someone has to be on vacation.
      if (off.length > 1 && off.some((o) => o.onVacation) && week.coincidence !== 'open') week.coincidence = off.some((o) => o.requested) ? 'open' : 'decided';
    }
    weeks.push({ ...week, names: [...names] });
  }
  return weeks;
}

/** Active people of the House and of the shared posts, with their periods of the year. */
export function buildVacationsView(input: {
  house: HouseSlug;
  year: number;
  people: readonly PersonRecord[];
  openings: ReadonlyMap<string, OpeningBalances>;
  periods: readonly VacationPeriod[];
  absences: readonly AwayRecord[];
  today: IsoDate;
}): VacationsView {
  const { first, last } = vacationWindow(input.year);
  const people: VacationPerson[] = input.people
    .filter((p) => p.active && belongsTo(p, input.house))
    .sort((a, b) => a.fullName.localeCompare(b.fullName, 'ca'))
    .map((person) => {
      const post = findPost(person.house, person.postKey);
      const opening = input.openings.get(person.id) ?? defaultOpeningBalances(input.year, person.startedOn);
      return {
        person,
        roleCode: post?.roleCode ?? null,
        postLabel: post ? ROLE_LABELS[post.roleCode] : person.postKey,
        entitledDays: opening.vacationDays + opening.carriedDays,
        carriedDays: opening.carriedDays,
        periods: input.periods.filter((p) => p.personId === person.id).sort((a, b) => a.startsOn.localeCompare(b.startsOn)),
        absences: input.absences
          .filter((a) => a.personId === person.id)
          .map((a) => countAbsence(a, input.today))
          .filter((a) => overlapOf(a, { startsOn: first, endsOn: last }))
          .sort((a, b) => a.startsOn.localeCompare(b.startsOn)),
      };
    });
  const rows = people.map((own): VacationRow => {
    const { requested, accepted } = vacationTotals(own.periods);
    return {
      ...own,
      periods: own.periods.map((period) => ({ ...period, days: periodDays(period), coincidences: coincidences(people, own.person.id, period) })),
      requestedDays: requested,
      acceptedDays: accepted,
      leftDays: own.entitledDays - requested - accepted,
      notices: ruleNotices(own.periods, own),
    };
  });
  const weeks = buildWeeks(input.year, rows);
  return {
    year: input.year,
    rows,
    weeks,
    pending: rows.flatMap((row) => row.periods).filter((p) => p.status === 'requested').length,
    coincidenceWeeks: weeks.filter((week) => week.coincidence).length,
    peopleWithDaysLeft: rows.filter((row) => row.leftDays > 0).length,
  };
}

export function vacationTotals(periods: readonly VacationPeriod[]): Record<VacationStatus, number> {
  return {
    requested: sumDays(periods.filter((p) => p.status === 'requested')),
    accepted: sumDays(periods.filter((p) => p.status === 'accepted')),
  };
}

export function vacancesHref(house: HouseSlug, year: number): string {
  return `/${house}/vacances?year=${year}`;
}
