// src/components/vacances/vacances-board.tsx
'use client';

import { useState, useTransition } from 'react';
import { unstable_rethrow } from 'next/navigation';
import { Plus } from 'lucide-react';
import { addVacationAction, deleteVacationAction, updateVacationAction } from '@/app/(app)/[house]/vacances/actions';
import { Dialog } from '@/components/dialog';
import { HousePageHeader } from '@/components/house-page-header';
import { SAVE_FAILED_MESSAGE } from '@/components/team/use-server-action';
import { Button } from '@/components/ui/button';
import { UndoToast, type ToastMessage } from '@/components/undo-toast';
import { YearSwitcher } from '@/components/year-switcher';
import type { ActionFailure } from '@/lib/action-result';
import { formatDateDdMmYyyy } from '@/lib/dates';
import type { HouseSlug } from '@/lib/houses';
import { cn } from '@/lib/utils';
import { vacancesHref, type VacationPeriod, type VacationsView } from '@/lib/vacations';
import { PeriodForm } from './period-form';
import { VacancesCalendar } from './vacances-calendar';
import { VacancesList } from './vacances-list';
import { VacancesStats } from './vacances-stats';

// `open` and the content are kept apart so the dialog can animate out with its
// content; `key` gives every opening a fresh form.
type DialogState = { open: boolean; personId: string | null; period: VacationPeriod | null; key: number };

const VIEWS = [
  { value: 'calendar', label: 'Calendari' },
  { value: 'list', label: 'Per persona' },
] as const;

/** The dates and status of a period as the Server Functions take them. */
const asInput = ({ startsOn, endsOn, status }: VacationPeriod) => ({
  startsOn: formatDateDdMmYyyy(startsOn),
  endsOn: formatDateDdMmYyyy(endsOn),
  status,
});

/** The Vacances page body (SPEC-006, first version): totals, the year's calendar, the list per person, the form and "Desfés". */
export function VacancesBoard({
  houseSlug,
  houseName,
  years,
  view,
}: Readonly<{ houseSlug: HouseSlug; houseName: string; years: readonly number[]; view: VacationsView }>) {
  // null until the director chooses: the calendar on desktop, the list on mobile.
  const [chosen, setChosen] = useState<(typeof VIEWS)[number]['value'] | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [dialog, setDialog] = useState<DialogState>({ open: false, personId: null, period: null, key: 0 });
  const [pending, startTransition] = useTransition();

  const showToast = (message: Omit<ToastMessage, 'key'>) => setToast((previous) => ({ ...message, key: (previous?.key ?? 0) + 1 }));
  const openDialog = (personId: string | null, period: VacationPeriod | null = null) =>
    setDialog((current) => ({ open: true, personId, period, key: current.key + 1 }));
  const closeDialog = () => setDialog((current) => ({ ...current, open: false }));

  function runNow(action: () => Promise<ActionFailure | { ok: true }>) {
    startTransition(async () => {
      try {
        const result = await action();
        if (!result.ok) showToast({ text: result.message, error: true });
      } catch (error) {
        // Let redirect() (for example to /no-access) keep working.
        unstable_rethrow(error);
        console.error(error);
        showToast({ text: SAVE_FAILED_MESSAGE, error: true });
      }
    });
  }

  function added(id: string, name: string) {
    closeDialog();
    showToast({ text: `Apuntada la petició de ${name}.`, undo: () => deleteVacationAction(houseSlug, { periodId: id }) });
  }

  function updated(before: VacationPeriod, text: string) {
    closeDialog();
    showToast({ text, undo: () => updateVacationAction(houseSlug, { periodId: before.id, ...asInput(before) }) });
  }

  function accept(period: VacationPeriod) {
    runNow(async () => {
      const result = await updateVacationAction(houseSlug, { periodId: period.id, ...asInput(period), status: 'accepted' });
      if (result.ok) updated(result.data.before, 'Vacances acceptades.');
      return result;
    });
  }

  function remove(period: VacationPeriod) {
    runNow(async () => {
      const result = await deleteVacationAction(houseSlug, { periodId: period.id });
      if (result.ok) {
        const { removed } = result.data;
        closeDialog();
        showToast({
          text: 'Esborrades.',
          undo: () => addVacationAction(houseSlug, { personId: removed.personId, year: removed.year, ...asInput(removed) }),
        });
      }
      return result;
    });
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-1.5">
          <HousePageHeader houseName={houseName} title={`Vacances ${view.year}`} />
          <p className="max-w-prose text-muted-foreground">
            Apunta el que demana cada persona i accepta-ho. Les coincidències només són avisos: decideixes tu.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <YearSwitcher years={years} year={view.year} hrefOf={(year) => vacancesHref(houseSlug, year)} />
          <Button type="button" onClick={() => openDialog(null)}>
            <Plus aria-hidden="true" />
            Apunta una petició
          </Button>
        </div>
      </div>

      <VacancesStats view={view} />

      <section aria-labelledby="vacances-team" className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <h2 id="vacances-team" className="text-xl">
            Equip
          </h2>
          <div role="group" aria-label="Vista" className="inline-flex self-start rounded-lg border border-border bg-background p-0.5 sm:ml-4 sm:self-auto">
            {VIEWS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={chosen === null ? undefined : chosen === value}
                onClick={() => setChosen(value)}
                className={cn(
                  'inline-flex min-h-9 items-center rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors duration-150 ease-out hover:text-foreground',
                  chosen === value && 'bg-secondary text-foreground',
                  chosen === null && (value === 'calendar' ? 'md:bg-secondary md:text-foreground' : 'max-md:bg-secondary max-md:text-foreground'),
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <ul aria-label="Llegenda" className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[0.8125rem] text-muted-foreground sm:ml-auto">
            <li className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="h-3 w-6 rounded-sm bg-leave-vacation" />
              Acceptades
            </li>
            <li className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="h-3 w-6 rounded-sm border-2 border-dashed border-accent" />
              Demanades, per decidir
            </li>
            <li className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="h-3 w-6 rounded-sm bg-leave-permit" />
              Permís
            </li>
            <li className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="h-3 w-6 rounded-sm bg-leave-sick" />
              Baixa
            </li>
          </ul>
        </div>

        <div className={cn(chosen === null && 'max-md:hidden', chosen === 'list' && 'hidden')}>
          <VacancesCalendar view={view} onOpen={(period) => openDialog(period.personId, period)} onAdd={openDialog} />
        </div>
        <div className={cn(chosen === null && 'md:hidden', chosen === 'calendar' && 'hidden')}>
          <VacancesList rows={view.rows} pending={pending} onOpen={(period) => openDialog(period.personId, period)} onAdd={openDialog} onAccept={accept} />
        </div>
      </section>

      <Dialog
        open={dialog.open}
        onClose={closeDialog}
        title={dialog.period ? 'Vacances' : 'Apunta una petició'}
        description={`Vacances ${view.year}`}
      >
        <PeriodForm
          key={dialog.key}
          houseSlug={houseSlug}
          year={view.year}
          rows={view.rows}
          initialPersonId={dialog.personId}
          period={dialog.period}
          busy={pending}
          onAdded={added}
          onUpdated={updated}
          onDelete={remove}
          onCancel={closeDialog}
        />
      </Dialog>

      {toast && <UndoToast key={toast.key} toast={toast} onDismiss={() => setToast((current) => (current?.key === toast.key ? null : current))} />}
    </div>
  );
}
