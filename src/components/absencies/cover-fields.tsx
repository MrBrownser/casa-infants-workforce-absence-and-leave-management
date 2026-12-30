import { Plus, Trash2, TriangleAlert } from 'lucide-react';
import { Controller, useFieldArray, useFormState, useWatch, type Control } from 'react-hook-form';
import { DateInput } from '@/components/date-input';
import { ErrorText, SuccessText } from '@/components/field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { COVER_NAME_MAX, OTHER_PERSON, type AbsenceFormInput } from '@/lib/absence-schemas';
import type { OpenRange } from '@/lib/absence-kinds';
import { coverGaps, coverNotices, gapText, standingCovers, type AbsencesView, type NamedCover } from '@/lib/absences';
import { formatDateDdMmYyyy, parseDateDdMmYyyy } from '@/lib/dates';

export type FormCover = AbsenceFormInput['covers'][number];

export function coverForGap({ startsOn, endsOn }: OpenRange): FormCover {
  return { who: '', name: '', startsOn: formatDateDdMmYyyy(startsOn), endsOn: endsOn ? formatDateDdMmYyyy(endsOn) : '' };
}

/** The stretch as dates once its first day is complete; no last day means until the absence ends. */
function readStretch({ who, startsOn, endsOn }: FormCover): (OpenRange & { personId: string | null }) | null {
  const first = parseDateDdMmYyyy(startsOn);
  const last = parseDateDdMmYyyy(endsOn);
  if (!first || (endsOn !== '' && !last)) return null;
  return { personId: who === '' || who === OTHER_PERSON ? null : who, startsOn: first, endsOn: last };
}

/**
 * Who covers, by stretches of days, and the days still uncovered. `range` is
 * null until the dates of the absence are complete. `focusIndex` is the stretch
 * the dialog opens on.
 */
export function CoverFields<TOutput>({
  control,
  view,
  absenceId,
  absentId,
  savedCovers,
  range,
  focusIndex,
}: Readonly<{
  control: Control<AbsenceFormInput, unknown, TOutput>;
  view: AbsencesView;
  absenceId: string | null;
  absentId: string;
  savedCovers: readonly NamedCover[];
  range: OpenRange | null;
  focusIndex: number | null;
}>) {
  const { fields, append, remove } = useFieldArray({ control, name: 'covers' });
  const { errors } = useFormState({ control, name: 'covers' });
  const covers = useWatch({ control, name: 'covers' });
  const stretches = covers.flatMap((cover) => readStretch(cover) ?? []);
  const gaps = range ? coverGaps(range, standingCovers(stretches, view.unavailable)) : [];

  // The Corretorn covers absences by definition, so they come first.
  const available = view.people
    .filter((p) => p.person.id !== absentId)
    .sort((a, b) => Number(b.roleCode === 'CT') - Number(a.roleCode === 'CT'))
    .map((p) => ({ id: p.person.id, label: p.roleCode === 'CT' ? `${p.person.fullName} (corretorn)` : p.person.fullName }));
  // Someone who covered and later left or moved House still shows.
  const gone = savedCovers.flatMap(({ personId, label }) => (personId && !available.some((p) => p.id === personId) ? [{ id: personId, label }] : []));

  return (
    <div className="flex flex-col gap-3">
      {fields.map((field, i) => {
        const stretch = covers[i] ? readStretch(covers[i]) : null;
        const error = errors.covers?.[i];
        const message = error?.who?.message ?? error?.name?.message ?? error?.startsOn?.message ?? error?.endsOn?.message;
        const errorId = `cover-${i}-error`;
        return (
          <div key={field.id} role="group" aria-label={`Tram ${i + 1}`} className="flex flex-col gap-2 rounded-xl border border-border bg-background/50 p-2.5 sm:p-3">
            <div className="flex gap-2">
              <Controller
                control={control}
                name={`covers.${i}.who`}
                render={({ field: who }) => (
                  <NativeSelect
                    aria-label="Qui cobreix"
                    data-autofocus={focusIndex === i ? true : undefined}
                    className="scroll-mt-24"
                    value={who.value}
                    onChange={who.onChange}
                    onBlur={who.onBlur}
                    aria-invalid={error?.who ? true : undefined}
                    aria-describedby={message ? errorId : undefined}
                  >
                    <option value="" disabled>
                      Tria qui
                    </option>
                    {[...available, ...gone].map(({ id, label }) => (
                      <option key={id} value={id}>
                        {label}
                      </option>
                    ))}
                    <option value={OTHER_PERSON}>Una altra persona…</option>
                  </NativeSelect>
                )}
              />
              <Button type="button" variant="ghost" size="icon" aria-label={`Treu el tram ${i + 1}`} onClick={() => remove(i)}>
                <Trash2 aria-hidden="true" />
              </Button>
            </div>
            {covers[i]?.who === OTHER_PERSON && (
              <Controller
                control={control}
                name={`covers.${i}.name`}
                render={({ field: name }) => (
                  <Input
                    aria-label="Nom de qui cobreix"
                    placeholder="Només el nom"
                    maxLength={COVER_NAME_MAX}
                    autoComplete="off"
                    value={name.value}
                    onChange={name.onChange}
                    onBlur={name.onBlur}
                    aria-invalid={error?.name ? true : undefined}
                    aria-describedby={message ? errorId : undefined}
                  />
                )}
              />
            )}
            <div className="flex items-center gap-2">
              {(['startsOn', 'endsOn'] as const).map((key) => (
                <Controller
                  key={key}
                  control={control}
                  name={`covers.${i}.${key}`}
                  render={({ field: day }) => (
                    <>
                      {key === 'endsOn' && <span className="text-[0.875rem] text-muted-foreground max-sm:sr-only">al</span>}
                      <DateInput
                        label={key === 'startsOn' ? 'Primer dia que cobreix' : 'Últim dia que cobreix'}
                        aria-label={key === 'startsOn' ? 'Primer dia que cobreix' : 'Últim dia que cobreix'}
                        min={range?.startsOn}
                        max={range?.endsOn ?? undefined}
                        openOn={(key === 'endsOn' ? stretch?.startsOn : undefined) ?? range?.startsOn}
                        value={day.value}
                        onChange={day.onChange}
                        onBlur={day.onBlur}
                        aria-invalid={error?.[key] ? true : undefined}
                        aria-describedby={message ? errorId : undefined}
                      />
                    </>
                  )}
                />
              ))}
            </div>
            {range?.endsOn === null && covers[i]?.endsOn === '' && <p className="text-[0.8125rem] text-muted-foreground">Sense últim dia, cobreix fins que torni.</p>}
            {message && <ErrorText id={errorId}>{message}</ErrorText>}
            {range &&
              stretch &&
              coverNotices(view, { id: absenceId, ...range }, stretch).map((notice) => (
                <p key={notice} className="flex items-start gap-1.5 text-[0.8125rem]">
                  <TriangleAlert aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-warning" />
                  <span>{notice}</span>
                </p>
              ))}
          </div>
        );
      })}
      {gaps.map((gap) => (
        <button
          key={gap.startsOn}
          type="button"
          onClick={() => append(coverForGap(gap))}
          className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-xl border-2 border-dashed border-accent bg-accent/15 px-3 py-2 text-left text-[0.875rem] tabular-nums transition-colors duration-150 ease-out hover:bg-accent/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex-1 first-letter:uppercase">{gapText(gap)}</span>
          <span className="inline-flex shrink-0 items-center gap-1 font-semibold">
            <Plus aria-hidden="true" className="size-4" />
            Tria qui
          </span>
        </button>
      ))}
      {range && fields.length > 0 && gaps.length === 0 && covers.every((cover) => cover.who !== '') && <SuccessText>Tots els dies estan coberts.</SuccessText>}
    </div>
  );
}
