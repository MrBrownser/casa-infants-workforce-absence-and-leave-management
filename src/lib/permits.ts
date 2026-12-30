// src/lib/permits.ts
// The permit types and their days: the only place to change them. Sources
// (checked on 28 December 2026): Estatut dels Treballadors arts. 37.3 and 48.4,
// and art. 38 of the Catalan social action agreement (79002575012007); the
// better of the two applies. They only propose a last day and warn.
import { addDays, daysBetween, weekdayOf, type IsoDate } from './dates';
import { holidayOn } from './holidays';

/** `natural`: every day. `working`: Monday to Friday, public holidays excluded. */
export type DayUnit = 'natural' | 'working' | 'week';

export type PermitType = {
  /** Stored in the database: never reuse or rename a key. */
  readonly key: string;
  readonly label: string;
  /** What the form proposes; null when it takes the time needed. */
  readonly length: { readonly amount: number; readonly unit: DayUnit } | null;
  /** Other lengths the type allows, as shortcuts in the form. The longest is the limit. */
  readonly choices?: readonly { readonly label: string; readonly amount: number }[];
  readonly hint: string;
};

/** Uninterrupted and within a year of the registration, so the form checks it further. */
export const MARRIAGE = 'marriage';

export const PERMIT_TYPES: readonly PermitType[] = [
  {
    key: MARRIAGE,
    label: 'Casament o parella registrada',
    length: { amount: 15, unit: 'natural' },
    hint: "15 dies naturals seguits, dins de l'any des del registre. Es poden partir si ho acordeu.",
  },
  {
    key: 'illness',
    label: "Malaltia greu, hospitalització o operació d'un familiar",
    // The Statute says "cinco días"; working days according to the Supreme Court (STS 1084/2025).
    length: { amount: 5, unit: 'working' },
    hint: '5 dies laborables.',
  },
  {
    key: 'death-close',
    label: 'Mort de la parella, pare, mare, fill o filla',
    length: { amount: 10, unit: 'working' },
    hint: '10 dies laborables. Poden començar fins a 4 setmanes després.',
  },
  {
    key: 'death-family',
    label: "Mort d'un altre familiar",
    length: { amount: 3, unit: 'working' },
    choices: [
      { label: '3 dies', amount: 3 },
      { label: '5 dies, si ha de viatjar', amount: 5 },
    ],
    hint: 'Avis, germans, nets, sogres, cunyats: 3 dies laborables, o 5 si ha de viatjar.',
  },
  {
    key: 'move',
    label: 'Mudança',
    // The agreement (art. 38.d) says "dos dies" and not which: working days is our reading.
    length: { amount: 2, unit: 'working' },
    hint: '2 dies laborables.',
  },
  { key: 'prenatal', label: 'Exàmens prenatals', length: null, hint: 'El temps que calgui, sense límit de dies.' },
  { key: 'duty', label: 'Deure públic (jurat, mesa electoral, citació)', length: null, hint: 'El temps que calgui, sense límit de dies.' },
  {
    key: 'birth',
    label: 'Naixement, adopció o acolliment',
    length: { amount: 20, unit: 'week' },
    choices: [
      { label: '6 setmanes', amount: 6 },
      { label: '20 setmanes', amount: 20 },
      { label: '34, si és monoparental', amount: 34 },
    ],
    hint: '20 setmanes, o 34 si és família monoparental. Les 6 primeres són seguides; la resta es pot partir.',
  },
];

export function findPermitType(key: string | null): PermitType | undefined {
  return PERMIT_TYPES.find((type) => type.key === key);
}

/** The most a type allows, in its own unit; null without a limit. */
export function permitLimit({ length, choices = [] }: PermitType): number | null {
  return length && Math.max(length.amount, ...choices.map((choice) => choice.amount));
}

export function isWorkingDay(date: IsoDate): boolean {
  return weekdayOf(date) < 5 && holidayOn(date) === null;
}

/** The last day of a permit of `amount` units that starts on `startsOn`. */
export function lastDayFor(startsOn: IsoDate, amount: number, unit: DayUnit): IsoDate {
  if (unit === 'natural') return addDays(startsOn, amount - 1);
  if (unit === 'week') return addDays(startsOn, amount * 7 - 1);
  let day = startsOn;
  let left = amount;
  for (;;) {
    if (isWorkingDay(day)) left -= 1;
    if (left <= 0) return day;
    day = addDays(day, 1);
  }
}

/** Length of a range in a unit; weeks can have decimals. */
export function countIn(unit: DayUnit, startsOn: IsoDate, endsOn: IsoDate): number {
  const days = daysBetween(startsOn, endsOn) + 1;
  if (unit === 'natural') return days;
  if (unit === 'week') return days / 7;
  let working = 0;
  for (let i = 0; i < days; i += 1) if (isWorkingDay(addDays(startsOn, i))) working += 1;
  return working;
}
