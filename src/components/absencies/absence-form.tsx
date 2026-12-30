'use client';

import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { EyeOff, ShieldCheck, Trash2 } from 'lucide-react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import type { z } from 'zod';
import { addAbsenceAction, updateAbsenceAction } from '@/app/(app)/[house]/absencies/actions';
import { Callout } from '@/components/callout';
import { DateInput } from '@/components/date-input';
import { ErrorText, Field } from '@/components/field';
import { useServerAction } from '@/components/team/use-server-action';
import { Button } from '@/components/ui/button';
import { NativeSelect } from '@/components/ui/native-select';
import { ABSENCE_KINDS, ABSENCE_KIND_LABELS, type AbsenceKind, type OpenRange } from '@/lib/absence-kinds';
import { addAbsenceSchema, toFormInput, type AbsenceFormInput } from '@/lib/absence-schemas';
import { checkAbsence, type Absence, type AbsencesView } from '@/lib/absences';
import { formatDateDdMmYyyy, parseDateDdMmYyyy } from '@/lib/dates';
import type { HouseSlug } from '@/lib/houses';
import { MARRIAGE, PERMIT_TYPES, findPermitType, lastDayFor } from '@/lib/permits';
import { cn } from '@/lib/utils';
import { CoverFields, coverForGap } from './cover-fields';

const KIND_HINTS: Record<AbsenceKind, string> = { permit: 'Casament, mudança…', sick: 'Només les dates' };

type Follows = 'type' | number | null;

const EMPTY: AbsenceFormInput = {
  personId: '',
  kind: 'permit',
  permitType: '',
  startsOn: '',
  endsOn: '',
  openEnded: false,
  coverNotNeeded: false,
  covers: [],
};

/** A new absence, or an existing one to change or delete. Warnings show live and never stop a save. */
export function AbsenceForm({
  houseSlug,
  view,
  absence,
  gap,
  busy,
  onAdded,
  onUpdated,
  onDelete,
  onCancel,
}: Readonly<{
  houseSlug: HouseSlug;
  view: AbsencesView;
  absence: Absence | null;
  /** Uncovered days to fill in: the form opens on them. */
  gap: OpenRange | null;
  busy: boolean;
  onAdded: (id: string, text: string) => void;
  onUpdated: (before: Absence, text: string) => void;
  onDelete: (absence: Absence) => void;
  onCancel: () => void;
}>) {
  const { error, pending, run } = useServerAction();
  const saved = absence ? toFormInput(absence) : EMPTY;
  const form = useForm<AbsenceFormInput, unknown, z.output<typeof addAbsenceSchema>>({
    resolver: zodResolver(addAbsenceSchema),
    mode: 'onTouched',
    defaultValues: gap ? { ...saved, covers: [...saved.covers, coverForGap(gap)] } : saved,
  });
  // Only to warn: the registration date is never sent nor saved.
  const [registered, setRegistered] = useState('');
  // What the last day follows as the first day changes: the days of the type,
  // the length chosen with a shortcut, or nothing once the director types it.
  const [follows, setFollows] = useState<Follows>(absence ? null : 'type');

  const { errors } = form.formState;
  const [personId, kind, permitType, startText, endText, openEnded, coverNotNeeded] = useWatch({
    control: form.control,
    name: ['personId', 'kind', 'permitType', 'startsOn', 'endsOn', 'openEnded', 'coverNotNeeded'],
  });
  const type = kind === 'permit' ? findPermitType(permitType) : undefined;
  const startsOn = parseDateDdMmYyyy(startText);
  const endsOn = openEnded ? null : parseDateDdMmYyyy(endText);
  const range = startsOn && (openEnded || endsOn) ? { startsOn, endsOn } : null;
  const check = range
    ? checkAbsence(view, { id: absence?.id ?? null, personId, kind, permitType: permitType || null, registeredOn: parseDateDdMmYyyy(registered), ...range })
    : null;
  const name =
    [...view.people, ...view.past].find((p) => p.person.id === personId)?.person.fullName ?? '';

  function proposeEnd(next = follows) {
    const { kind: nextKind, permitType: nextType, startsOn: first, openEnded: open } = form.getValues();
    setFollows(next);
    if (next === null || open) return;
    const length = nextKind === 'permit' ? findPermitType(nextType)?.length : null;
    const start = parseDateDdMmYyyy(first);
    form.setValue('endsOn', length && start ? formatDateDdMmYyyy(lastDayFor(start, next === 'type' ? length.amount : next, length.unit)) : '');
    form.clearErrors('endsOn');
  }

  function chooseKind(next: AbsenceKind) {
    form.setValue('kind', next);
    // A sick leave never carries a type.
    form.setValue('permitType', '');
    form.clearErrors('permitType');
    proposeEnd(follows && 'type');
  }

  const onSubmit = form.handleSubmit(() => {
    const values = form.getValues();
    if (!absence) {
      let id = '';
      run(
        async () => {
          const result = await addAbsenceAction(houseSlug, values);
          if (result.ok) id = result.data.id;
          return result;
        },
        () => onAdded(id, kind === 'sick' ? `Apuntada la baixa de ${name}.` : `Apuntat el permís de ${name}.`),
      );
      return;
    }
    let before = absence;
    run(
      async () => {
        const result = await updateAbsenceAction(houseSlug, absence.id, values);
        if (result.ok) before = result.data.before;
        return result;
      },
      () => onUpdated(before, `${ABSENCE_KIND_LABELS[kind]} de ${name}: canvis desats.`),
    );
  });

  const waiting = pending || busy;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col">
      <div className="flex flex-col gap-5 px-5 py-5 md:px-6">
        <fieldset className="grid grid-cols-2 gap-2">
          <legend className="sr-only">Què apuntes?</legend>
          {ABSENCE_KINDS.map((value) => (
            <label
              key={value}
              className={cn(
                'flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors duration-150 ease-out',
                kind === value ? 'border-primary ring-1 ring-primary' : 'border-border hover:bg-hover',
              )}
            >
              <input type="radio" name="kind" value={value} checked={kind === value} onChange={() => chooseKind(value)} className="mt-1 accent-primary" />
              <span>
                <span className="block font-semibold">{ABSENCE_KIND_LABELS[value]}</span>
                <span className="text-[0.8125rem] text-muted-foreground">{KIND_HINTS[value]}</span>
              </span>
            </label>
          ))}
        </fieldset>

        {!absence && (
          <Field id="absence-person" label="Persona" error={errors.personId?.message}>
            <Controller
              control={form.control}
              name="personId"
              render={({ field }) => (
                <NativeSelect
                  id="absence-person"
                  data-autofocus
                  value={field.value}
                  // No onBlur: the dialog opens on this field, so leaving it for "Baixa" would show an error.
                  onChange={field.onChange}
                  aria-invalid={errors.personId ? true : undefined}
                  aria-describedby={errors.personId ? 'absence-person-error' : undefined}
                >
                  <option value="" disabled>
                    Tria una persona
                  </option>
                  {view.people.map(({ person }) => (
                    <option key={person.id} value={person.id}>
                      {person.fullName}
                    </option>
                  ))}
                </NativeSelect>
              )}
            />
          </Field>
        )}

        {kind === 'permit' ? (
          <div className="flex flex-col gap-1.5">
            <Field id="absence-type" label="Tipus de permís" hint={type?.hint} error={errors.permitType?.message}>
              <Controller
                control={form.control}
                name="permitType"
                render={({ field }) => (
                  <NativeSelect
                    id="absence-type"
                    value={type ? field.value : ''}
                    onChange={(event) => {
                      field.onChange(event.target.value);
                      proposeEnd(follows && 'type');
                    }}
                    onBlur={field.onBlur}
                    aria-invalid={errors.permitType ? true : undefined}
                    aria-describedby={errors.permitType ? 'absence-type-error' : undefined}
                  >
                    <option value="" disabled>
                      Tria el tipus
                    </option>
                    {PERMIT_TYPES.map(({ key, label }) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </NativeSelect>
                )}
              />
            </Field>
            <p className="flex items-start gap-1.5 text-[0.8125rem] text-muted-foreground">
              <EyeOff aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
              <span>El tipus només el veus tu, aquí. A la resta de llocs hi surt «Permís».</span>
            </p>
          </div>
        ) : (
          <p className="flex items-start gap-2 rounded-lg bg-info-bg p-3 text-sm text-info">
            <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span>Apunta només les dates. No escriguis enlloc el motiu ni el diagnòstic.</span>
          </p>
        )}

        {type?.key === MARRIAGE && (
          <Field id="absence-registered" label="Data del registre (opcional)" hint="Serveix per avisar-te si el permís surt de l'any. No la guardem.">
            <DateInput id="absence-registered" label="Data del registre" value={registered} onChange={setRegistered} />
          </Field>
        )}

        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <Field id="absence-startsOn" label="Primer dia" error={errors.startsOn?.message}>
              <Controller
                control={form.control}
                name="startsOn"
                render={({ field }) => (
                  <DateInput
                    id="absence-startsOn"
                    label="Primer dia"
                    value={field.value}
                    onChange={(value) => {
                      field.onChange(value);
                      proposeEnd();
                    }}
                    onBlur={field.onBlur}
                    aria-invalid={errors.startsOn ? true : undefined}
                    aria-describedby={errors.startsOn ? 'absence-startsOn-error' : undefined}
                  />
                )}
              />
            </Field>
            {!openEnded && (
              <Field id="absence-endsOn" label="Últim dia" error={errors.endsOn?.message}>
                <Controller
                  control={form.control}
                  name="endsOn"
                  render={({ field }) => (
                    <DateInput
                      id="absence-endsOn"
                      label="Últim dia"
                      min={startsOn ?? undefined}
                      openOn={startsOn}
                      value={field.value}
                      onChange={(value) => {
                        field.onChange(value);
                        setFollows(null);
                      }}
                      onBlur={field.onBlur}
                      aria-invalid={errors.endsOn ? true : undefined}
                      aria-describedby={errors.endsOn ? 'absence-endsOn-error' : undefined}
                    />
                  )}
                />
              </Field>
            )}
          </div>
          {type?.length && type.choices && !openEnded && (
            <div role="group" aria-label="Durada des del primer dia" className="flex flex-wrap gap-2">
              {type.choices.map(({ label, amount }) => (
                <Button
                  key={label}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="tabular-nums"
                  disabled={!startsOn}
                  onClick={() => proposeEnd(amount)}
                >
                  {label}
                </Button>
              ))}
            </div>
          )}
          <label className="flex min-h-8 cursor-pointer items-center gap-2 text-[0.875rem]">
            <input
              type="checkbox"
              checked={openEnded}
              onChange={(event) => {
                form.setValue('openEnded', event.target.checked);
                form.setValue('endsOn', '');
                form.clearErrors('endsOn');
                proposeEnd('type');
              }}
              className="size-4 accent-primary"
            />
            Encara no se sap quan torna
          </label>
        </div>

        <div aria-live="polite" className="flex flex-col gap-2 empty:hidden">
          {check?.error && !errors.endsOn && <Callout tone="error">{check.error}</Callout>}
          {check?.notices.map((notice) => (
            <Callout key={notice} tone="warning">
              {notice}
            </Callout>
          ))}
          {check?.summary && <Callout tone="success">{check.summary}</Callout>}
        </div>

        <section aria-labelledby="absence-cover" className="flex flex-col gap-3 border-t border-border pt-5">
          <h3 id="absence-cover" className="text-[1rem]">
            Qui cobreix <span className="font-normal text-muted-foreground">(opcional)</span>
          </h3>
          {!coverNotNeeded && !range && !absence && (
            <p className="text-[0.8125rem] text-muted-foreground">Posa primer les dates i podràs triar qui cobreix cada dia.</p>
          )}
          {!coverNotNeeded && (
            <CoverFields
              control={form.control}
              view={view}
              absenceId={absence?.id ?? null}
              absentId={personId}
              savedCovers={absence?.covers ?? []}
              range={check?.error ? null : range}
              focusIndex={gap ? saved.covers.length : null}
            />
          )}
          <label className="flex min-h-8 cursor-pointer items-center gap-2 text-[0.875rem]">
            <input
              type="checkbox"
              checked={coverNotNeeded}
              onChange={(event) => form.setValue('coverNotNeeded', event.target.checked)}
              className="size-4 accent-primary"
            />
            No cal cobrir-ho
          </label>
        </section>

        {error && <ErrorText>{error}</ErrorText>}
      </div>

      <div className="sticky bottom-0 flex gap-2 border-t border-border bg-card px-5 py-3 max-sm:*:flex-1 sm:justify-end sm:py-4 md:rounded-b-2xl md:px-6">
        {absence ? (
          <Button type="button" variant="destructive" disabled={waiting} onClick={() => onDelete(absence)} className="sm:mr-auto">
            <Trash2 aria-hidden="true" />
            Esborra
          </Button>
        ) : (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel·la
          </Button>
        )}
        <Button type="submit" disabled={waiting}>
          {absence ? 'Desa els canvis' : 'Apunta-la'}
        </Button>
      </div>
    </form>
  );
}
