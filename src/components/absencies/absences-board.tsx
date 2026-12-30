'use client';

import { useState, useTransition } from 'react';
import { unstable_rethrow } from 'next/navigation';
import { Plus } from 'lucide-react';
import { addAbsenceAction, deleteAbsenceAction, updateAbsenceAction } from '@/app/(app)/[house]/absencies/actions';
import { Dialog } from '@/components/dialog';
import { HousePageHeader } from '@/components/house-page-header';
import { SAVE_FAILED_MESSAGE } from '@/components/team/use-server-action';
import { Button } from '@/components/ui/button';
import { UndoToast, type ToastMessage } from '@/components/undo-toast';
import type { OpenRange } from '@/lib/absence-kinds';
import { toFormInput } from '@/lib/absence-schemas';
import type { Absence, AbsenceRow, AbsencesView } from '@/lib/absences';
import type { HouseSlug } from '@/lib/houses';
import { AbsenceForm } from './absence-form';
import { AbsencesList } from './absences-list';
import { Uncovered } from './uncovered';

// `open` and the content are kept apart so the dialog can animate out with its
// content; `key` gives every opening a fresh form.
type DialogState = { open: boolean; title: string; absence: Absence | null; gap: OpenRange | null; key: number };

/** The Absències page body: what is uncovered, who is away, the form and "Desfés". */
export function AbsencesBoard({ houseSlug, houseName, view }: Readonly<{ houseSlug: HouseSlug; houseName: string; view: AbsencesView }>) {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [dialog, setDialog] = useState<DialogState>({ open: false, title: '', absence: null, gap: null, key: 0 });
  const [pending, startTransition] = useTransition();

  const showToast = (message: Omit<ToastMessage, 'key'>) => setToast((previous) => ({ ...message, key: (previous?.key ?? 0) + 1 }));
  const openNew = () => setDialog(({ key }) => ({ open: true, title: 'Apunta una absència', absence: null, gap: null, key: key + 1 }));
  const openRow = ({ absence, person }: AbsenceRow, gap: OpenRange | null = null) =>
    setDialog(({ key }) => ({ open: true, title: person.fullName, absence, gap, key: key + 1 }));
  const closeDialog = () => setDialog((current) => ({ ...current, open: false }));

  function added(id: string, text: string) {
    closeDialog();
    showToast({ text, undo: () => deleteAbsenceAction(houseSlug, { absenceId: id }) });
  }

  function updated(before: Absence, text: string) {
    closeDialog();
    showToast({ text, undo: () => updateAbsenceAction(houseSlug, before.id, toFormInput(before)) });
  }

  function remove(absence: Absence) {
    startTransition(async () => {
      try {
        const result = await deleteAbsenceAction(houseSlug, { absenceId: absence.id });
        if (!result.ok) {
          showToast({ text: result.message, error: true });
          return;
        }
        const { removed } = result.data;
        closeDialog();
        showToast({ text: 'Absència esborrada.', undo: () => addAbsenceAction(houseSlug, toFormInput(removed)) });
      } catch (error) {
        // Let redirect() (for example to /no-access) keep working.
        unstable_rethrow(error);
        console.error(error);
        showToast({ text: SAVE_FAILED_MESSAGE, error: true });
      }
    });
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-1.5">
          <HousePageHeader houseName={houseName} title="Absències" />
          <p className="max-w-prose text-muted-foreground">
            Permisos i baixes de l&apos;equip. El que apuntes ja queda aprovat, i t&apos;avisem dels dies que falta cobrir.
          </p>
        </div>
        <Button type="button" className="self-start md:self-auto" onClick={openNew}>
          <Plus aria-hidden="true" />
          Apunta una absència
        </Button>
      </div>

      <Uncovered items={view.uncovered} onChoose={openRow} />
      <AbsencesList view={view} onOpen={openRow} />

      <Dialog open={dialog.open} onClose={closeDialog} title={dialog.title}>
        <AbsenceForm
          key={dialog.key}
          houseSlug={houseSlug}
          view={view}
          absence={dialog.absence}
          gap={dialog.gap}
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
