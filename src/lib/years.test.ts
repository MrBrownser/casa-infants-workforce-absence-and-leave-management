import { describe, expect, it } from 'vitest';
import { pickYear } from './years';

describe('pickYear', () => {
  it.each([undefined, '2026', '2025', 'abcd', ['2026', '2027']])('shows 2027 for ?year=%o, before and during the year', (param) => {
    expect(pickYear(param, '2026-12-26')).toBe(2027);
    expect(pickYear(param, '2027-03-01')).toBe(2027);
  });

  it('follows the current year and the URL once there are more years', () => {
    expect(pickYear(undefined, '2027-12-31', [2027, 2028])).toBe(2027);
    expect(pickYear(undefined, '2028-01-01', [2027, 2028])).toBe(2028);
    expect(pickYear('2027', '2028-01-01', [2027, 2028])).toBe(2027);
  });
});
