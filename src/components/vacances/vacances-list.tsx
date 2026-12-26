import { ChevronRight, Plus, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatDateDdMmYyyy } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { VACATION_STATUS_LABELS, formatLength, type VacationPeriod, type VacationRow } from '@/lib/vacations';
import { daysText } from './vacances-stats';

function Notice({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <p className="flex items-start gap-1.5 text-[0.8125rem]">
      <TriangleAlert aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-warning" />
      <span>{children}</span>
    </p>
  );
}

/** One card per person with their periods and every warning in words; the default on mobile. */
export function VacancesList({
  rows,
  pending,
  onOpen,
  onAdd,
  onAccept,
}: Readonly<{
  rows: readonly VacationRow[];
  pending: boolean;
  onOpen: (period: VacationPeriod) => void;
  onAdd: (personId: string) => void;
  onAccept: (period: VacationPeriod) => void;
}>) {
  return (
    <ul className="grid items-start gap-3 md:grid-cols-2">
      {rows.map((row) => (
        <li key={row.person.id} className="flex flex-col gap-3 rounded-xl bg-card p-4 shadow-clay">
          <div>
            <h3 className="text-[0.9375rem]">{row.person.fullName}</h3>
            <p className="text-[0.8125rem] tabular-nums text-muted-foreground">
              {row.postLabel} · {daysText(row)}
            </p>
          </div>
          {row.notices.map((notice) => (
            <Notice key={notice}>{notice}</Notice>
          ))}
          {row.periods.length === 0 && <p className="text-[0.875rem] text-muted-foreground">Encara no ha demanat res.</p>}
          {row.periods.map((period) => {
            const dates = `${formatDateDdMmYyyy(period.startsOn)} – ${formatDateDdMmYyyy(period.endsOn)}`;
            return (
              <div
                key={period.id}
                className={cn(
                  'flex flex-col gap-2 rounded-lg p-3',
                  period.status === 'accepted' ? 'bg-leave-vacation text-leave-vacation-foreground' : 'border-2 border-dashed border-accent',
                )}
              >
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => onOpen(period)} className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-2 text-left">
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold tabular-nums">{dates}</span>
                      <span className="block text-[0.8125rem] tabular-nums">
                        {formatLength(period.days)} · {VACATION_STATUS_LABELS[period.status]}
                      </span>
                    </span>
                    {period.status === 'accepted' && <ChevronRight aria-hidden="true" className="size-4 shrink-0" />}
                  </button>
                  {period.status === 'requested' && (
                    <Button type="button" variant="secondary" size="sm" disabled={pending} aria-label={`Accepta ${dates}`} onClick={() => onAccept(period)}>
                      Accepta
                    </Button>
                  )}
                </div>
                {period.coincidences.map((text) => (
                  <Notice key={text}>{text}</Notice>
                ))}
              </div>
            );
          })}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="-ml-2 self-start text-primary"
            aria-label={`Apunta una petició de ${row.person.fullName}`}
            onClick={() => onAdd(row.person.id)}
          >
            <Plus aria-hidden="true" />
            Petició
          </Button>
        </li>
      ))}
    </ul>
  );
}
