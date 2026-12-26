'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Trash2 } from 'lucide-react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import type { z } from 'zod';
import { addVacationAction, updateVacationAction } from '@/app/(app)/[house]/vacances/actions';
import { Callout } from '@/components/callout';
import { DateInput } from '@/components/date-input';
import { ErrorText, Field } from '@/components/field';
import { useServerAction } from '@/components/team/use-server-action';
import { Button } from '@/components/ui/button';
import { NativeSelect } from '@/components/ui/native-select';
import { addDays, formatDateDdMmYyyy, parseDateDdMmYyyy } from '@/lib/dates';
import type { HouseSlug } from '@/lib/houses';
import { addVacationSchema } from '@/lib/vacation-schemas';
import { checkPeriod, periodDays, vacationWindow, type VacationPeriod, type VacationRow, type VacationStatus } from '@/lib/vacations';

type FormInput = z.input<typeof addVacationSchema>;
type FormOutput = z.output<typeof addVacationSchema>;

/** A new request, or an existing period to change, accept or delete. Warnings show live and never stop a save. */
export function PeriodForm({
  houseSlug,
  year,
  rows,
  initialPersonId,
  period,
  busy,
  onAdded,
  onUpdated,
  onDelete,
  onCancel,
}: Readonly<{
  houseSlug: HouseSlug;
  year: number;
  rows: readonly VacationRow[];
  initialPersonId: string | null;
  period: VacationPeriod | null;
  busy: boolean;
  onAdded: (id: string, name: string) => void;
  onUpdated: (before: VacationPeriod, text: string) => void;
  onDelete: (period: VacationPeriod) => void;
  onCancel: () => void;
}>) {
  const { error, pending, run } = useServerAction();
  const form = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(addVacationSchema),
    mode: 'onTouched',
    defaultValues: {
      personId: initialPersonId ?? '',
      year,
      startsOn: period ? formatDateDdMmYyyy(period.startsOn) : '',
      endsOn: period ? formatDateDdMmYyyy(period.endsOn) : '',
      status: period?.status ?? 'requested',
    },
  });
  const { errors } = form.formState;
  const [personId, startText, endText] = useWatch({ control: form.control, name: ['personId', 'startsOn', 'endsOn'] });
  const row = rows.find((r) => r.person.id === personId);
  const startsOn = parseDateDdMmYyyy(startText);
  const endsOn = parseDateDdMmYyyy(endText);
  const check = startsOn && endsOn ? checkPeriod(rows, { personId, periodId: period?.id ?? null, year, startsOn, endsOn }) : null;
  const { first, last } = vacationWindow(year);
  const accepted = period?.status === 'accepted';
  const rest = row ? row.leftDays + (period ? periodDays(period) : 0) : 0;
  const lengths = [
    { label: '1 setmana', days: 7 },
    { label: '2 setmanes', days: 14 },
    { label: '3 setmanes', days: 21 },
    ...(rest > 0 ? [{ label: `La resta (${rest} dies)`, days: rest }] : []),
  ];

  const save = (status: VacationStatus) =>
    form.handleSubmit(() => {
      const name = row?.person.fullName ?? '';
      const values = form.getValues();
      if (!period) {
        let id = '';
        run(
          async () => {
            const result = await addVacationAction(houseSlug, { ...values, status });
            if (result.ok) id = result.data.id;
            return result;
          },
          () => onAdded(id, name),
        );
        return;
      }
      let before = period;
      run(
        async () => {
          const result = await updateVacationAction(houseSlug, { periodId: period.id, startsOn: values.startsOn, endsOn: values.endsOn, status });
          if (result.ok) before = result.data.before;
          return result;
        },
        () => {
          const what = status === 'accepted' ? 'acceptades' : accepted ? 'tornades a pendents' : 'desades';
          onUpdated(before, `Vacances de ${name} ${what}.`);
        },
      );
    });

  const waiting = pending || busy;

  return (
    <form onSubmit={save(period?.status ?? 'requested')} noValidate className="flex flex-col">
      <div className="flex flex-col gap-5 px-5 py-5 md:px-6">
        <Field id="vacation-person" label="Persona" error={errors.personId?.message}>
          <NativeSelect
            id="vacation-person"
            data-autofocus={initialPersonId ? undefined : true}
            disabled={period !== null}
            aria-invalid={errors.personId ? true : undefined}
            aria-describedby={errors.personId ? 'vacation-person-error' : undefined}
            value={personId}
            onChange={(event) => form.setValue('personId', event.target.value, { shouldValidate: true })}
          >
            <option value="" disabled>
              Tria una persona
            </option>
            {rows.map((r) => (
              <option key={r.person.id} value={r.person.id}>
                {r.person.fullName}
              </option>
            ))}
          </NativeSelect>
        </Field>

        <div className="grid grid-cols-2 gap-3">
          {(['startsOn', 'endsOn'] as const).map((name) => (
            <Field key={name} id={`vacation-${name}`} label={name === 'startsOn' ? 'Primer dia' : 'Últim dia'} error={errors[name]?.message}>
              <Controller
                control={form.control}
                name={name}
                render={({ field }) => (
                  <DateInput
                    id={`vacation-${name}`}
                    label={name === 'startsOn' ? 'Primer dia' : 'Últim dia'}
                    min={name === 'endsOn' && startsOn && startsOn >= first && startsOn <= last ? startsOn : first}
                    max={last}
                    openOn={name === 'endsOn' ? startsOn : null}
                    data-autofocus={initialPersonId && !period && name === 'startsOn' ? true : undefined}
                    disabled={accepted}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    aria-invalid={errors[name] ? true : undefined}
                    aria-describedby={errors[name] ? `vacation-${name}-error` : undefined}
                  />
                )}
              />
            </Field>
          ))}
        </div>

        {accepted ? (
          <p className="-mt-2 text-[0.8125rem] text-muted-foreground">Ja estan acceptades. Torna-les a pendents per canviar-ne les dates.</p>
        ) : (
          <div role="group" aria-label="Durada des del primer dia" className="-mt-2 flex flex-wrap gap-2">
            {lengths.map(({ label, days }) => (
              <Button
                key={label}
                type="button"
                variant="outline"
                size="sm"
                className="tabular-nums"
                disabled={!startsOn}
                onClick={() => startsOn && form.setValue('endsOn', formatDateDdMmYyyy(addDays(startsOn, days - 1)), { shouldValidate: true })}
              >
                {label}
              </Button>
            ))}
          </div>
        )}

        <div aria-live="polite" className="flex flex-col gap-2">
          {check?.error && !errors.endsOn && <Callout tone="error">{check.error}</Callout>}
          {check?.notices.map((notice) => (
            <Callout key={notice} tone="warning">
              {notice}
            </Callout>
          ))}
          {check?.summary && <Callout tone="success">{check.summary}</Callout>}
          {error && <ErrorText>{error}</ErrorText>}
        </div>
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-border bg-background/50 px-5 py-4 sm:flex-row sm:justify-end md:px-6">
        {period ? (
          <Button type="button" variant="destructive" disabled={waiting} onClick={() => onDelete(period)} className="sm:mr-auto">
            <Trash2 aria-hidden="true" />
            Esborra
          </Button>
        ) : (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel·la
          </Button>
        )}
        {!period && (
          <Button type="submit" disabled={waiting}>
            Apunta-la
          </Button>
        )}
        {period && !accepted && (
          <>
            <Button type="submit" variant="outline" disabled={waiting}>
              Desa les dates
            </Button>
            <Button type="button" disabled={waiting} onClick={save('accepted')}>
              Accepta-les
            </Button>
          </>
        )}
        {period && accepted && (
          <Button type="button" variant="secondary" disabled={waiting} onClick={save('requested')}>
            Torna-les a pendents
          </Button>
        )}
      </div>
    </form>
  );
}
