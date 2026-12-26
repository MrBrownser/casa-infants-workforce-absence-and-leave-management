'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { NativeSelect } from '@/components/ui/native-select';
import { Tooltip } from '@/components/ui/tooltip';
import { addDays, formatDateCa, weekdayOf, type IsoDate } from '@/lib/dates';
import { holidayOn } from '@/lib/holidays';
import { WEEKDAYS, addMonths, clampText, monthNameCa, monthOf, monthWeeks, type Month } from '@/lib/month-grid';
import { cn } from '@/lib/utils';

const HEADER_SELECT = 'h-10 rounded-md border-transparent bg-transparent pl-2 pr-7 font-semibold hover:bg-hover md:h-9';

/**
 * One month to pick a day from. Arrow keys move by day and week, Home and End
 * to the ends of the week, PageUp and PageDown by month. Public holidays stand
 * out but can be picked: rules about them belong to the forms.
 */
export function MonthCalendar({
  selected,
  initial,
  min,
  max,
  today,
  onPick,
}: Readonly<{ selected: IsoDate | null; initial: IsoDate; min: IsoDate; max: IsoDate; today: IsoDate; onPick: (date: IsoDate) => void }>) {
  const [active, setActive] = useState(() => clampText(initial, min, max));
  const gridRef = useRef<HTMLTableElement>(null);
  const moveFocus = useRef(false);
  const month = monthOf(active);
  const year = Number(month.slice(0, 4));

  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    gridRef.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
  }, [active]);

  /** Same day of another month, or its last day when that month is shorter. */
  function inMonth(next: Month): IsoDate {
    const target = clampText(next, monthOf(min), monthOf(max));
    const lastDay = addDays(`${addMonths(target, 1)}-01`, -1);
    return clampText(clampText(`${target}-${active.slice(8)}`, `${target}-01`, lastDay), min, max);
  }

  function onKeyDown(event: React.KeyboardEvent) {
    const moves: Record<string, () => IsoDate> = {
      ArrowLeft: () => addDays(active, -1),
      ArrowRight: () => addDays(active, 1),
      ArrowUp: () => addDays(active, -7),
      ArrowDown: () => addDays(active, 7),
      Home: () => addDays(active, -weekdayOf(active)),
      End: () => addDays(active, 6 - weekdayOf(active)),
      PageUp: () => inMonth(addMonths(month, -1)),
      PageDown: () => inMonth(addMonths(month, 1)),
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    const next = clampText(move(), min, max);
    if (next === active) return;
    moveFocus.current = true;
    setActive(next);
  }

  function dayButton(date: IsoDate, weekday: number) {
    const holiday = holidayOn(date);
    const button = (
      <button
        type="button"
        tabIndex={date === active ? 0 : -1}
        disabled={date < min || date > max}
        aria-label={`${WEEKDAYS[weekday].long}, ${formatDateCa(date)}${holiday ? `, festiu: ${holiday}` : ''}`}
        aria-current={date === today ? 'date' : undefined}
        onClick={() => onPick(date)}
        className={cn(
          'flex h-10 w-11 items-center justify-center rounded-md text-[0.9375rem] tabular-nums transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:text-muted-foreground/50 md:w-10',
          date !== selected && (holiday ? 'bg-info-bg font-semibold enabled:text-info enabled:hover:ring-1 enabled:hover:ring-info' : 'enabled:hover:bg-hover'),
          date === selected && 'bg-primary font-semibold text-primary-foreground',
          date === today && date !== selected && 'font-semibold underline underline-offset-4',
        )}
      >
        {Number(date.slice(8))}
      </button>
    );
    return holiday ? <Tooltip label={holiday}>{button}</Tooltip> : button;
  }

  // Always six rows: a calendar that changes height can jump to the other side of its field.
  const weeks = monthWeeks(month);
  while (weeks.length < 6) weeks.push(Array.from({ length: 7 }, () => null));
  const holidays = weeks.flat().flatMap((date) => {
    const name = date && holidayOn(date);
    return name ? [{ date, name }] : [];
  });
  const months = Array.from({ length: 12 }, (_, index) => `${year}-${String(index + 1).padStart(2, '0')}`).filter(
    (value) => value >= monthOf(min) && value <= monthOf(max),
  );
  const firstYear = Number(min.slice(0, 4));
  const years = Array.from({ length: Number(max.slice(0, 4)) - firstYear + 1 }, (_, index) => firstYear + index);

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-1">
        <Button type="button" variant="ghost" size="icon" aria-label="Mes anterior" disabled={month <= monthOf(min)} onClick={() => setActive(inMonth(addMonths(month, -1)))}>
          <ChevronLeft aria-hidden="true" />
        </Button>
        <NativeSelect aria-label="Mes" wrapperClassName="flex-1" className={HEADER_SELECT} value={month} onChange={(event) => setActive(inMonth(event.target.value))}>
          {months.map((value) => (
            <option key={value} value={value}>
              {monthNameCa(Number(value.slice(5)))}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label="Any"
          wrapperClassName="w-20"
          className={cn(HEADER_SELECT, 'tabular-nums')}
          value={year}
          onChange={(event) => setActive(inMonth(`${event.target.value}-${month.slice(5)}`))}
        >
          {years.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </NativeSelect>
        <Button type="button" variant="ghost" size="icon" aria-label="Mes següent" disabled={month >= monthOf(max)} onClick={() => setActive(inMonth(addMonths(month, 1)))}>
          <ChevronRight aria-hidden="true" />
        </Button>
      </div>
      <table ref={gridRef} role="grid" aria-label={`${monthNameCa(Number(month.slice(5)))} ${year}`} onKeyDown={onKeyDown} className="border-collapse">
        <thead>
          <tr>
            {WEEKDAYS.map((day) => (
              <th key={day.short} scope="col" abbr={day.long} className="h-8 text-center text-[0.75rem] font-medium text-muted-foreground">
                {day.short}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, index) => (
            <tr key={index}>
              {week.map((date, weekday) => (
                <td key={weekday} role="gridcell" aria-selected={date !== null && date === selected} className="h-10 p-0">
                  {date && dayButton(date, weekday)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {/* Touch screens have no hover: the names are also written here. w-0 keeps them from widening the calendar. */}
      <div className="min-h-7 w-0 min-w-full px-2 py-1 text-[0.8125rem] text-info">
        {holidays.length > 0 && (
          <ul aria-label="Festius del mes" className="flex flex-wrap gap-x-3 gap-y-0.5">
            {holidays.map(({ date, name }) => (
              <li key={date}>
                <span className="font-semibold tabular-nums">{Number(date.slice(8))}</span> {name}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
