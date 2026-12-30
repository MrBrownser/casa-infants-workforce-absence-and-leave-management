import { Plus, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { addDays, daysBetween, type IsoDate } from '@/lib/dates';
import { ABSENCE_KIND_LABELS, openRangeText } from '@/lib/absence-kinds';
import { cn } from '@/lib/utils';
import {
  VACATION_STATUS_LABELS,
  formatDays,
  rangeText,
  vacationWindow,
  type VacationPeriod,
  type VacationsView,
} from '@/lib/vacations';
import { daysText } from './vacances-stats';

const MONTHS = ['Gener', 'Febrer', 'Març', 'Abril', 'Maig', 'Juny', 'Juliol', 'Agost', 'Setembre', 'Octubre', 'Novembre', 'Desembre', 'Gener'];

/** Position on the track, clipped to the visible window, as CSS percentages. */
function placeOn(first: IsoDate, last: IsoDate) {
  const span = daysBetween(first, last) + 1;
  return (startsOn: IsoDate, endsOn: IsoDate) => {
    const from = startsOn < first ? first : startsOn;
    const to = endsOn > last ? last : endsOn;
    return { left: `${(daysBetween(first, from) / span) * 100}%`, width: `${((daysBetween(from, to) + 1) / span) * 100}%` };
  };
}

/**
 * The year on one track per person, January to the next 31 January. Bars open
 * the form and never move here: the director asked that accepted vacations
 * cannot be dragged.
 */
export function VacancesCalendar({
  view,
  onOpen,
  onAdd,
}: Readonly<{ view: VacationsView; onOpen: (period: VacationPeriod) => void; onAdd: (personId: string) => void }>) {
  const { first, last } = vacationWindow(view.year);
  const place = placeOn(first, last);
  const months = MONTHS.map((name, i) => {
    const iso = (m: number) => `${view.year + Math.floor(m / 12)}-${String((m % 12) + 1).padStart(2, '0')}-01`;
    return { key: iso(i), name, style: place(iso(i), addDays(iso(i + 1), -1)) };
  });

  return (
    <div className="overflow-x-auto rounded-2xl bg-card shadow-clay">
      <div className="grid min-w-[1180px] grid-cols-[150px_1fr] md:grid-cols-[250px_1fr]">
        <div className="sticky left-0 z-10 border-r border-border bg-card">
          <div className="flex h-[76px] items-end border-b border-border px-4 pb-2 text-[0.75rem] text-muted-foreground">Persones fora cada setmana</div>
          {view.rows.map((row) => (
            <div key={row.person.id} className="flex h-14 items-center gap-2 border-b border-border px-4 last:border-0">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[0.875rem] font-semibold leading-tight">{row.person.fullName}</p>
                <p className="flex items-center gap-1 text-[0.75rem] leading-tight tabular-nums text-muted-foreground">
                  {row.notices.length > 0 && (
                    <TriangleAlert role="img" aria-label={row.notices.join(' ')} className="size-3.5 shrink-0 text-warning">
                      <title>{row.notices.join('\n')}</title>
                    </TriangleAlert>
                  )}
                  <span className="truncate">{daysText(row)}</span>
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="text-muted-foreground max-md:hidden"
                aria-label={`Apunta una petició de ${row.person.fullName}`}
                onClick={() => onAdd(row.person.id)}
              >
                <Plus aria-hidden="true" />
              </Button>
            </div>
          ))}
        </div>

        <div className="relative overflow-hidden">
          {months.map((month) => (
            <div key={month.key} aria-hidden="true" className="absolute inset-y-0 border-l border-border/70" style={{ left: month.style.left }} />
          ))}
          <div className="relative h-10 border-b border-border">
            {months.map((month) => (
              <span key={month.key} className="absolute inset-y-0 flex items-center overflow-hidden px-2 text-[0.8125rem] font-medium" style={month.style}>
                {month.name}
              </span>
            ))}
          </div>
          <div className="relative h-9 border-b border-border bg-background/50">
            {view.weeks
              .filter((week) => week.maxOff > 0)
              .map((week) => (
                <div key={week.startsOn} className="absolute inset-y-1 px-px" style={place(week.startsOn, week.endsOn)}>
                  <span
                    title={`Setmana ${rangeText(week)}: ${week.names.join(', ')}`}
                    className={cn(
                      'grid h-full place-items-center rounded-sm text-[0.75rem] font-semibold tabular-nums',
                      week.coincidence === 'open' && 'bg-accent text-accent-foreground',
                      week.coincidence === 'decided' && 'bg-warning-bg text-foreground ring-1 ring-inset ring-warning',
                      !week.coincidence && 'bg-secondary text-sage-foreground',
                    )}
                  >
                    {week.maxOff}
                  </span>
                </div>
              ))}
          </div>
          {view.rows.map((row) => (
            <div key={row.person.id} className="relative h-14 border-b border-border last:border-0">
              {row.absences.map((absence) => {
                const kind = ABSENCE_KIND_LABELS[absence.kind];
                const text = `${row.person.fullName}, ${kind.toLowerCase()} ${openRangeText(absence.open ? { ...absence, endsOn: null } : absence)}`;
                return (
                  <span
                    key={absence.id}
                    role="img"
                    aria-label={text}
                    title={text}
                    style={place(absence.startsOn, absence.endsOn)}
                    className={cn(
                      'absolute inset-y-2 flex items-center overflow-hidden whitespace-nowrap rounded-md px-1 text-[0.75rem] font-semibold',
                      absence.kind === 'sick' ? 'bg-leave-sick text-leave-sick-foreground' : 'bg-leave-permit text-leave-permit-foreground',
                      absence.open && 'fade-end',
                    )}
                  >
                    {/* A shorter bar would cut the word; its colour is in the legend. */}
                    {daysBetween(absence.startsOn, absence.endsOn) >= 20 && <span className="truncate">{kind}</span>}
                  </span>
                );
              })}
              {row.periods.map((period) => {
                const label = `${row.person.fullName}, ${rangeText(period)}, ${formatDays(period.days)}, ${VACATION_STATUS_LABELS[period.status]}`;
                return (
                  <button
                    key={period.id}
                    type="button"
                    onClick={() => onOpen(period)}
                    title={[label, ...period.coincidences].join('\n')}
                    aria-label={[label, ...period.coincidences].join('. ')}
                    style={place(period.startsOn, period.endsOn)}
                    className={cn(
                      'absolute inset-y-2 flex cursor-pointer items-center justify-center gap-0.5 overflow-hidden whitespace-nowrap rounded-md text-[0.75rem] font-semibold tabular-nums transition-shadow duration-150 ease-out hover:shadow-clay focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      period.status === 'accepted'
                        ? 'bg-leave-vacation text-leave-vacation-foreground'
                        : 'border-2 border-dashed border-accent bg-card text-foreground',
                    )}
                  >
                    {period.coincidences.length > 0 && period.days >= 10 && <TriangleAlert aria-hidden="true" className="size-3 shrink-0 text-warning" />}
                    {period.days >= 7 && period.days}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
