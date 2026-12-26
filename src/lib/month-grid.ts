// The month shown by the date picker, Monday first as on the director's rota.
import { addDays, isoDateToDate, weekdayOf, type IsoDate } from './dates';

/** `YYYY-MM`. Compares correctly as a string. */
export type Month = string;

export const WEEKDAYS = [
  { short: 'dl', long: 'dilluns' },
  { short: 'dt', long: 'dimarts' },
  { short: 'dc', long: 'dimecres' },
  { short: 'dj', long: 'dijous' },
  { short: 'dv', long: 'divendres' },
  { short: 'ds', long: 'dissabte' },
  { short: 'dg', long: 'diumenge' },
] as const;

const monthName = new Intl.DateTimeFormat('ca', { month: 'long', timeZone: 'UTC' });

/** 1 to 12, without the article ("agost"). */
export function monthNameCa(month: number): string {
  return monthName.format(new Date(Date.UTC(2027, month - 1, 1)));
}

export function monthOf(date: IsoDate): Month {
  return date.slice(0, 7);
}

export function addMonths(month: Month, count: number): Month {
  const date = isoDateToDate(`${month}-01`);
  date.setUTCMonth(date.getUTCMonth() + count);
  return date.toISOString().slice(0, 7);
}

/** The weeks of a month; days of the neighbouring months are null. */
export function monthWeeks(month: Month): (IsoDate | null)[][] {
  const first = `${month}-01`;
  const days: (IsoDate | null)[] = Array.from({ length: weekdayOf(first) }, () => null);
  for (let day = first; monthOf(day) === month; day = addDays(day, 1)) days.push(day);
  while (days.length % 7 !== 0) days.push(null);
  return Array.from({ length: days.length / 7 }, (_, week) => days.slice(week * 7, week * 7 + 7));
}

export function clampText<T extends string>(value: T, min: T, max: T): T {
  if (value < min) return min;
  return value > max ? max : value;
}
