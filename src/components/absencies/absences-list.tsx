import { ChevronRight } from 'lucide-react';
import { ABSENCE_KIND_LABELS, openRangeText, overlapOf } from '@/lib/absence-kinds';
import type { Absence, AbsenceRow, AbsencesView } from '@/lib/absences';
import { addDays, daysBetween, formatDateDdMmYyyy, type IsoDate } from '@/lib/dates';
import { findPermitType } from '@/lib/permits';
import { cn } from '@/lib/utils';
import { formatDays } from '@/lib/vacations';

function datesText({ startsOn, endsOn }: Absence): string {
  if (endsOn === null) return `Des del ${formatDateDdMmYyyy(startsOn)}`;
  return startsOn === endsOn ? formatDateDdMmYyyy(startsOn) : `${formatDateDdMmYyyy(startsOn)} – ${formatDateDdMmYyyy(endsOn)}`;
}

/** Who covers, drawn over the days of the absence: each stretch as wide as its days, honey where nobody does. */
function CoverStrip({ row, today }: Readonly<{ row: AbsenceRow; today: IsoDate }>) {
  const { absence, covered, gaps } = row;
  const stretches = [
    ...covered.map((cover) => ({ ...cover, uncovered: false })),
    ...gaps.map((gap) => ({ ...gap, label: 'Falta cobrir', uncovered: true })),
  ].sort((a, b) => a.startsOn.localeCompare(b.startsOn));
  if (stretches.length === 0) return null;
  // Without a last day the strip needs an end to give each stretch a width.
  const known = [today, ...stretches.map((s) => s.endsOn ?? s.startsOn)].sort().at(-1)!;
  const shown = { startsOn: absence.startsOn, endsOn: absence.endsOn ?? addDays(known, 21) };
  return (
    <span className={cn('mt-1 flex h-8 gap-1', absence.endsOn === null && 'fade-end')}>
      {stretches.map((stretch, i) => {
        const range = overlapOf(stretch, shown);
        return (
          <span
            key={i}
            title={`${stretch.label} ${openRangeText(stretch)}`}
            style={{ flexGrow: range?.endsOn ? daysBetween(range.startsOn, range.endsOn) + 1 : 1 }}
            className={cn(
              'flex min-w-10 basis-0 items-center overflow-hidden rounded-md px-2 text-[0.75rem] font-semibold',
              stretch.uncovered ? 'border-2 border-dashed border-accent bg-accent/15 text-foreground' : 'bg-secondary text-secondary-foreground',
            )}
          >
            <span className="truncate">{stretch.label}</span>
            <span className="sr-only"> {openRangeText(stretch)}. </span>
          </span>
        );
      })}
    </span>
  );
}

function AbsenceCard({ row, today, onOpen }: Readonly<{ row: AbsenceRow; today: IsoDate; onOpen: (row: AbsenceRow) => void }>) {
  const { absence, person, postLabel } = row;
  const type = findPermitType(absence.permitType);
  const length = absence.endsOn ? formatDays(daysBetween(absence.startsOn, absence.endsOn) + 1) : 'encara no se sap quan torna';
  return (
    <button
      type="button"
      onClick={() => onOpen(row)}
      className="grid w-full cursor-pointer items-center gap-x-6 gap-y-3 rounded-xl bg-card p-4 text-left shadow-clay transition-colors duration-150 ease-out hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:grid-cols-[15rem_1fr_auto] md:px-5"
    >
      <span className="min-w-0">
        <span className="block font-semibold leading-tight">{person.fullName}</span>
        <span className="block text-[0.8125rem] text-muted-foreground">
          {postLabel}
          {!person.active && ' · Antic membre'}
        </span>
      </span>
      <span className="flex min-w-0 flex-col gap-1">
        <span className="flex flex-wrap items-baseline gap-x-2 gap-y-1 tabular-nums">
          <span
            className={cn(
              'rounded-md px-2 py-0.5 text-[0.8125rem] font-semibold',
              absence.kind === 'sick' ? 'bg-leave-sick text-leave-sick-foreground' : 'bg-leave-permit text-leave-permit-foreground',
            )}
          >
            {ABSENCE_KIND_LABELS[absence.kind]}
          </span>
          <span className="font-medium">{datesText(absence)}</span>
          <span className="text-[0.8125rem] text-muted-foreground">{length}</span>
        </span>
        {type && <span className="text-[0.8125rem] text-muted-foreground">{type.label}</span>}
        {absence.coverNotNeeded ? <span className="text-[0.8125rem] text-muted-foreground">No cal cobrir-ho</span> : <CoverStrip row={row} today={today} />}
      </span>
      <ChevronRight aria-hidden="true" className="size-4 text-muted-foreground max-md:hidden" />
    </button>
  );
}

/** The three groups of the page: away now, coming up and over. */
export function AbsencesList({ view, onOpen }: Readonly<{ view: AbsencesView; onOpen: (row: AbsenceRow) => void }>) {
  const groups = [
    { key: 'now', title: 'Ara són fora', rows: view.now, empty: 'Avui no hi ha ningú de permís ni de baixa.' },
    { key: 'next', title: 'Properament', rows: view.next, empty: 'No hi ha res apuntat.' },
    ...(view.past.length > 0 ? [{ key: 'past', title: 'Acabades', rows: view.past, empty: '' }] : []),
  ];
  return groups.map(({ key, title, rows, empty }) => (
    <section key={key} aria-labelledby={`absences-${key}`} className="flex flex-col gap-3">
      <h2 id={`absences-${key}`} className="text-xl">
        {title}
      </h2>
      {rows.length === 0 && <p className="text-[0.875rem] text-muted-foreground">{empty}</p>}
      {rows.length > 0 && (
        <ul className="grid gap-3">
          {rows.map((row) => (
            <li key={row.absence.id}>
              <AbsenceCard row={row} today={view.today} onOpen={onOpen} />
            </li>
          ))}
        </ul>
      )}
    </section>
  ));
}
