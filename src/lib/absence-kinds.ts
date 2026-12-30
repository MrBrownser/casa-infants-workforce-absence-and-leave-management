// src/lib/absence-kinds.ts
// The two kinds of absence and how long one counts, for Absències and Vacances.
// Nothing here knows the type of a permit: only Absències reads it.
import { addDays, formatDateDdMmYyyy, type IsoDate } from './dates';

export const ABSENCE_KINDS = ['permit', 'sick'] as const;
export type AbsenceKind = (typeof ABSENCE_KINDS)[number];

export const ABSENCE_KIND_LABELS: Record<AbsenceKind, string> = { permit: 'Permís', sick: 'Baixa' };

/** Both days included; `endsOn` is null while nobody knows when the person returns. */
export type OpenRange = { startsOn: IsoDate; endsOn: IsoDate | null };

/** What other pages may know about an absence: never the type of a permit. */
export type AwayRecord = OpenRange & { id: string; personId: string; kind: AbsenceKind };

/** An absence with the last day it counts until; `open` when that day is not the real one. */
export type CountedAbsence = { id: string; kind: AbsenceKind; startsOn: IsoDate; endsOn: IsoDate; open: boolean };

/** With no last day, an absence counts this many days ahead: more would warn on every vacation of the year. */
export const OPEN_ABSENCE_DAYS = 30;

export function countedEnd({ startsOn, endsOn }: OpenRange, today: IsoDate): IsoDate {
  return endsOn ?? addDays(startsOn > today ? startsOn : today, OPEN_ABSENCE_DAYS);
}

export function countAbsence({ id, kind, startsOn, endsOn }: AwayRecord, today: IsoDate): CountedAbsence {
  return { id, kind, startsOn, endsOn: countedEnd({ startsOn, endsOn }, today), open: endsOn === null };
}

const ddMm = (date: IsoDate) => formatDateDdMmYyyy(date).slice(0, 5);

/** "del 17/05 al 24/05", "el 28/04", "des del 08/04": dates inside a sentence. */
export function openRangeText({ startsOn, endsOn }: OpenRange): string {
  if (endsOn === null) return `des del ${ddMm(startsOn)}`;
  return startsOn === endsOn ? `el ${ddMm(startsOn)}` : `del ${ddMm(startsOn)} al ${ddMm(endsOn)}`;
}

/** The days two ranges share, null when they share none. */
export function overlapOf(a: OpenRange, b: OpenRange): OpenRange | null {
  const startsOn = a.startsOn > b.startsOn ? a.startsOn : b.startsOn;
  const endsOn = a.endsOn === null ? b.endsOn : b.endsOn === null || a.endsOn < b.endsOn ? a.endsOn : b.endsOn;
  return endsOn === null || startsOn <= endsOn ? { startsOn, endsOn } : null;
}

/** "permís del 17/05 al 23/05", or "baixa des del 12/04" when the overlap runs to a last day nobody knows. */
export function sharedAbsenceText(absence: OpenRange & { kind: AbsenceKind; open?: boolean }, range: OpenRange): string | null {
  const overlap = overlapOf(range, absence);
  if (!overlap) return null;
  const unknownEnd = absence.open && overlap.endsOn === absence.endsOn;
  return `${ABSENCE_KIND_LABELS[absence.kind].toLowerCase()} ${openRangeText(unknownEnd ? { ...overlap, endsOn: null } : overlap)}`;
}
