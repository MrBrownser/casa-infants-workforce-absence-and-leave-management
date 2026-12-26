'use client';

import { useRef, useState } from 'react';
import { Popover } from '@base-ui/react/popover';
import { CalendarDays } from 'lucide-react';
import { MonthCalendar } from '@/components/month-calendar';
import { Input } from '@/components/ui/input';
import { useMediaQuery } from '@/components/use-media-query';
import { formatDateDdMmYyyy, maskDate, parseDateDdMmYyyy, todayInMadrid, type IsoDate } from '@/lib/dates';
import { cn } from '@/lib/utils';

/**
 * A day, typed or picked from a calendar. It always reads and writes
 * dd/mm/aaaa, whatever the browser language (docs/domain.md §10), which a
 * native date input does not. On touch screens the whole field opens the
 * calendar and the keyboard stays closed. `min` and `max` limit the calendar
 * only: typed dates are checked by the form's schema.
 */
export function DateInput({
  label,
  value,
  onChange,
  onBlur,
  min = '2000-01-01',
  max = '2100-12-31',
  openOn,
  disabled,
  className,
  ...props
}: Readonly<
  Omit<React.ComponentProps<'input'>, 'value' | 'onChange' | 'onBlur' | 'min' | 'max'> & {
    /** The field's label, to name the calendar button. */
    label: string;
    value: string;
    onChange: (value: string) => void;
    onBlur?: () => void;
    min?: IsoDate;
    max?: IsoDate;
    /** Where the calendar opens while the field is empty; today by default. */
    openOn?: IsoDate | null;
  }
>) {
  const [open, setOpen] = useState(false);
  const touch = useMediaQuery('(pointer: coarse)', false);
  const boxRef = useRef<HTMLDivElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const selected = parseDateDdMmYyyy(value);

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <div ref={boxRef} className={cn('relative w-full max-w-44', className)}>
        <Input
          {...props}
          disabled={disabled}
          value={value}
          onChange={(event) => onChange(maskDate(event.target.value))}
          // Moving into the calendar is not leaving the field: no error yet.
          onBlur={(event) => {
            if (!open && !boxRef.current?.contains(event.relatedTarget)) onBlur?.();
          }}
          onClick={() => {
            if (touch) setOpen(true);
          }}
          inputMode={touch ? 'none' : 'numeric'}
          autoComplete="off"
          placeholder="dd/mm/aaaa"
          className="pr-11 tabular-nums"
        />
        <Popover.Trigger
          type="button"
          disabled={disabled}
          aria-label={`${label}: obre el calendari`}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 ease-out hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 md:w-10"
        >
          <CalendarDays aria-hidden="true" className="size-4" />
        </Popover.Trigger>
      </div>
      <Popover.Portal>
        <Popover.Positioner anchor={boxRef} align="start" sideOffset={6} collisionPadding={8} className="z-[80]">
          <Popover.Popup
            ref={popupRef}
            aria-label={label}
            initialFocus={() => popupRef.current?.querySelector<HTMLElement>('[role="grid"] [tabindex="0"]') ?? true}
            className="rounded-2xl border border-border bg-card p-2 text-card-foreground shadow-sheet outline-none transition-opacity duration-150 ease-out data-ending-style:opacity-0 data-starting-style:opacity-0"
          >
            <MonthCalendar
              selected={selected}
              initial={selected ?? openOn ?? todayInMadrid()}
              min={min}
              max={max}
              today={todayInMadrid()}
              onPick={(date) => {
                onChange(formatDateDdMmYyyy(date));
                onBlur?.();
                setOpen(false);
              }}
            />
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
