// The years the app shows. The director starts clean on 1 January 2027, so
// earlier years are hidden (their rows stay in the database). Add a year here
// when she needs it: the year switcher appears as soon as there are two.
import { parseYearParam, type IsoDate } from './dates';

export const YEARS: readonly number[] = [2027];

/** The `?year=` asked for when the app shows it; else the current year, else the latest one shown. */
export function pickYear(param: string | string[] | undefined, today: IsoDate, years: readonly number[] = YEARS): number {
  const asked = parseYearParam(param);
  if (asked !== null && years.includes(asked)) return asked;
  const current = Number(today.slice(0, 4));
  return years.includes(current) ? current : years[years.length - 1];
}
