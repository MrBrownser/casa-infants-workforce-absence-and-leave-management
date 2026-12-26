import { describe, expect, it } from 'vitest';
import { pickYear, shownYears } from './years';

describe('shownYears', () => {
  it('is only 2027 without other data, and adds the years that hold some, once and in order', () => {
    expect(shownYears([])).toEqual([2027]);
    expect(shownYears([2027])).toEqual([2027]);
    expect(shownYears([2028, 2026, 2027, 2026])).toEqual([2026, 2027, 2028]);
  });
});

describe('pickYear', () => {
  it.each([undefined, '2025', 'abcd', ['2026', '2027']])('opens 2027 for ?year=%o, even in 2026 with data of 2026', (param) => {
    expect(pickYear(param, '2026-12-26', [2026, 2027])).toBe(2027);
  });

  it('opens a year with data when asked, and ignores it without data', () => {
    expect(pickYear('2026', '2026-12-26', [2026, 2027])).toBe(2026);
    expect(pickYear('2026', '2026-12-26', [2027])).toBe(2027);
  });

  it('follows the current year once it is in YEARS', () => {
    expect(pickYear(undefined, '2027-12-31', [2027, 2028], [2027, 2028])).toBe(2027);
    expect(pickYear(undefined, '2028-01-01', [2027, 2028], [2027, 2028])).toBe(2028);
  });
});
