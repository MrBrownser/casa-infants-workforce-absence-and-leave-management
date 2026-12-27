// src/lib/holidays.test.ts
// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { isIsoDate, weekdayOf } from './dates';
import { HOLIDAYS, holidayOn } from './holidays';

describe('holidays', () => {
  it.each([2026, 2027])('lists the 14 public holidays of %i, none on a Sunday (Catalonia plus Barcelona, docs/domain.md §9)', (year) => {
    const dates = Object.keys(HOLIDAYS[year]);
    expect(dates).toHaveLength(14);
    expect(dates.every((date) => isIsoDate(date) && date.startsWith(`${year}-`) && weekdayOf(date) !== 6)).toBe(true);
  });

  it('names a holiday', () => {
    expect(holidayOn('2026-12-25')).toBe('Nadal');
    expect(holidayOn('2026-09-24')).toBe('La Mercè');
    expect(holidayOn('2027-05-17')).toBe('Segona Pasqua');
    expect(holidayOn('2027-11-01')).toBe('Tots Sants');
  });

  it('returns null on a working day', () => {
    expect(holidayOn('2026-12-23')).toBeNull();
  });

  it('leaves out the holidays that fall on a Sunday and are not moved', () => {
    expect(holidayOn('2026-11-01')).toBeNull();
    expect(holidayOn('2026-12-06')).toBeNull();
    expect(holidayOn('2027-08-15')).toBeNull();
    expect(holidayOn('2027-12-26')).toBeNull();
  });

  it('returns null for a year without a list', () => {
    expect(holidayOn('2028-01-01')).toBeNull();
  });
});
