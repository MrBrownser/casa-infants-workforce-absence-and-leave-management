// The years the app shows. The director starts clean on 1 January 2027, so
// earlier years only appear when they hold data, and never open by default.
import { parseYearParam, type IsoDate } from './dates';

/** Always shown, with or without data. Add a year when she needs to plan it. */
export const YEARS: readonly number[] = [2027];

/** YEARS plus the years with saved data, in order. */
export function shownYears(yearsWithData: readonly number[], years: readonly number[] = YEARS): number[] {
  return [...new Set([...years, ...yearsWithData])].sort((a, b) => a - b);
}

/**
 * The `?year=` asked for when it is one of `shown`. Otherwise the current year
 * when it is in YEARS, else the latest of YEARS: a year that only appears
 * because it holds data has to be chosen.
 */
export function pickYear(param: string | string[] | undefined, today: IsoDate, shown: readonly number[], years: readonly number[] = YEARS): number {
  const asked = parseYearParam(param);
  if (asked !== null && shown.includes(asked)) return asked;
  const current = Number(today.slice(0, 4));
  return years.includes(current) ? current : years[years.length - 1];
}
