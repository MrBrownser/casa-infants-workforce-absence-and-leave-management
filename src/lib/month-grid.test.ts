import { describe, expect, it } from 'vitest';
import { addMonths, clampText, monthNameCa, monthWeeks } from './month-grid';

describe('monthWeeks', () => {
  it('starts on Monday and pads the other months', () => {
    const weeks = monthWeeks('2027-08'); // 1 August 2027 is a Sunday
    expect(weeks[0]).toEqual([null, null, null, null, null, null, '2027-08-01']);
    expect(weeks[1][0]).toBe('2027-08-02');
    expect(weeks).toHaveLength(6);
    expect(weeks[5].slice(0, 3)).toEqual(['2027-08-30', '2027-08-31', null]);
  });

  it('knows leap years', () => {
    expect(monthWeeks('2028-02').flat().filter(Boolean)).toHaveLength(29);
    expect(monthWeeks('2027-02')).toHaveLength(4);
  });
});

it('moves across years, names months in Catalan and clamps', () => {
  expect(addMonths('2027-12', 1)).toBe('2028-01');
  expect(addMonths('2027-01', -1)).toBe('2026-12');
  expect(monthNameCa(8)).toBe('agost');
  expect(clampText('2026-05', '2027-01', '2028-01')).toBe('2027-01');
  expect(clampText('2029-05', '2027-01', '2028-01')).toBe('2028-01');
});
