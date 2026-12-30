import { rangeText, type VacationsView } from '@/lib/vacations';
import { cn } from '@/lib/utils';

function Stat({ label, value, sub, waiting = false }: Readonly<{ label: string; value: string; sub: string; waiting?: boolean }>) {
  return (
    <div className={cn('rounded-xl bg-card p-4 shadow-clay', waiting && 'border-l-4 border-l-accent')}>
      <p className="text-[0.8125rem] font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 text-[1.5rem] font-[650] leading-tight tabular-nums sm:text-[1.875rem]">{value}</p>
      <p className="text-[0.8125rem] tabular-nums text-muted-foreground">{sub}</p>
    </div>
  );
}

export function VacancesStats({ view }: Readonly<{ view: VacationsView }>) {
  const { pending, coincidenceWeeks, peopleWithDaysLeft } = view;
  const first = view.weeks.find((week) => week.coincidence);
  // Two people on leave at once is not a coincidence here, but the calendar counts them.
  const together = view.weeks.some((week) => week.maxOff > 1);
  return (
    <section aria-label="Resum" className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 md:gap-4">
      <Stat
        label="Per decidir"
        value={pending ? `${pending} ${pending === 1 ? 'petició' : 'peticions'}` : 'Cap'}
        sub={pending ? 'Esperen que les acceptis' : 'No hi ha cap petició pendent'}
        waiting={pending > 0}
      />
      <Stat
        label="Setmanes amb coincidències"
        value={coincidenceWeeks ? String(coincidenceWeeks) : 'Cap'}
        sub={first ? `La primera, ${rangeText(first)}` : together ? 'Ningú fa vacances quan falta algú altre' : 'Mai hi ha dues persones fora alhora'}
        waiting={view.weeks.some((week) => week.coincidence === 'open')}
      />
      <Stat
        label="Dies per demanar"
        value={peopleWithDaysLeft ? `${peopleWithDaysLeft} ${peopleWithDaysLeft === 1 ? 'persona' : 'persones'}` : 'Cap'}
        sub={peopleWithDaysLeft ? 'Encara els queden dies' : 'Tothom ha demanat tots els dies'}
      />
    </section>
  );
}

/** "21 de 31 dies · en queden 10". */
export function daysText({ entitledDays, leftDays }: { entitledDays: number; leftDays: number }): string {
  const base = `${entitledDays - leftDays} de ${entitledDays} dies`;
  if (leftDays === 0) return base;
  return `${base} · ${leftDays > 0 ? `en queden ${leftDays}` : `en sobren ${-leftDays}`}`;
}
