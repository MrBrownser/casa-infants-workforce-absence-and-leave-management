import { describe, expect, it } from 'vitest';
import { PERMIT_TYPES, countIn, findPermitType, isWorkingDay, lastDayFor, permitLimit } from './permits';

describe('PERMIT_TYPES', () => {
  it('has the days of the Statute and the agreement', () => {
    const days = Object.fromEntries(PERMIT_TYPES.map((t) => [t.key, t.length && [t.length.amount, t.length.unit, permitLimit(t)]]));
    expect(days).toEqual({
      marriage: [15, 'natural', 15],
      illness: [5, 'working', 5],
      'death-close': [10, 'working', 10],
      'death-family': [3, 'working', 5],
      move: [2, 'working', 2],
      prenatal: null,
      duty: null,
      birth: [20, 'week', 34],
    });
  });

  it('finds nothing for an unknown or empty key', () => {
    expect(findPermitType('gone')).toBeUndefined();
    expect(findPermitType(null)).toBeUndefined();
  });
});

describe('days', () => {
  it('works Monday to Friday, public holidays excluded', () => {
    expect(isWorkingDay('2027-05-14')).toBe(true);
    expect(isWorkingDay('2027-05-15')).toBe(false);
    expect(isWorkingDay('2027-05-17')).toBe(false); // Segona Pasqua
  });

  it.each([
    ['2027-05-10', 15, 'natural', '2027-05-24'],
    ['2027-05-10', 10, 'working', '2027-05-24'],
    ['2027-05-14', 2, 'working', '2027-05-18'],
    ['2027-05-15', 1, 'working', '2027-05-18'], // starts on a Saturday, Monday is a holiday
    ['2027-03-01', 20, 'week', '2027-07-18'],
  ] as const)('from %s, %i %s end on %s, and count back the same', (startsOn, amount, unit, endsOn) => {
    expect(lastDayFor(startsOn, amount, unit)).toBe(endsOn);
    expect(countIn(unit, startsOn, endsOn)).toBe(amount);
  });
});
