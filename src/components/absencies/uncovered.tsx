import { Button } from '@/components/ui/button';
import { ABSENCE_KIND_LABELS, type OpenRange } from '@/lib/absence-kinds';
import { gapText, type AbsenceRow, type AbsencesView } from '@/lib/absences';

/** What waits for the director's decision, so in honey (DESIGN.md): the days nobody covers. */
export function Uncovered({
  items,
  onChoose,
}: Readonly<{ items: AbsencesView['uncovered']; onChoose: (row: AbsenceRow, gap: OpenRange) => void }>) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="absences-uncovered" className="rounded-xl border-l-4 border-accent bg-card p-4 shadow-clay md:p-5">
      <h2 id="absences-uncovered" className="text-xl">
        Falta decidir qui cobreix
      </h2>
      <ul className="mt-2 divide-y divide-border">
        {items.map(({ row, gap }) => (
          <li key={`${row.absence.id}-${gap.startsOn}`} className="flex flex-col gap-x-4 gap-y-2 py-3 last:pb-0 sm:flex-row sm:items-center">
            <p className="min-w-0 flex-1">
              <span className="font-semibold">{row.person.fullName}</span>
              <span className="text-muted-foreground"> · {row.postLabel}</span>
              <span className="block text-[0.875rem] tabular-nums">
                {ABSENCE_KIND_LABELS[row.absence.kind]}: {gapText(gap)}
              </span>
            </p>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="self-start max-sm:h-11 sm:self-auto"
              aria-label={`Tria qui cobreix ${row.person.fullName}: ${gapText(gap)}`}
              onClick={() => onChoose(row, gap)}
            >
              Tria qui cobreix
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
