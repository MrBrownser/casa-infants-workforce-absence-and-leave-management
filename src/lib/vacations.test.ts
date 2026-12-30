import { describe, expect, it } from 'vitest';
import type { AwayRecord } from './absence-kinds';
import type { PersonRecord } from './team';
import { areIncompatible, buildVacationsView, checkPeriod, formatLength, ruleNotices, type VacationPeriod, type VacationStatus } from './vacations';

const person = (id: string, postKey: string, over: Partial<PersonRecord> = {}): PersonRecord => ({
  id, fullName: id, house: 'paulo-freire', postKey, seat: 1, startedOn: '2025-09-01', active: true, ...over,
});
const period = (personId: string, startsOn: string, endsOn: string, status: VacationStatus = 'requested'): VacationPeriod => ({
  id: `${personId}-${startsOn}`, personId, year: 2027, startsOn, endsOn, status,
});
const people = [
  person('Nit1', 'en'),
  person('Nit2', 'en', { seat: 2 }),
  person('Referent', 'er'),
  person('Pedagoga', 'pdg', { house: null }),
  person('Altra', 'er', { house: 'carme-aymerich' }),
  person('Antiga', 'tfm', { active: false }),
];
const view = (periods: VacationPeriod[], openings = new Map(), absences: AwayRecord[] = []) =>
  buildVacationsView({ house: 'paulo-freire', year: 2027, people, openings, periods, absences, today: '2027-04-12' });
const rowOf = (v: ReturnType<typeof view>, id: string) => v.rows.find((r) => r.person.id === id)!;

describe('areIncompatible', () => {
  it('follows the director: night with night, TFM with TFT, ET with TFT, in any order', () => {
    expect(areIncompatible('EN', 'EN')).toBe(true);
    expect(areIncompatible('TFT', 'TFM')).toBe(true);
    expect(areIncompatible('ET', 'TFT')).toBe(true);
    expect(areIncompatible('ET', 'TFM')).toBe(false);
    expect(areIncompatible('ER', 'EN')).toBe(false);
    expect(areIncompatible(null, null)).toBe(false);
  });
});

describe('ruleNotices', () => {
  const entitled = { entitledDays: 31, carriedDays: 0 };
  const lengths = (...days: number[]) =>
    days.map((n, i) => ({ startsOn: `2027-0${i * 2 + 1}-01`, endsOn: new Date(Date.UTC(2027, i * 2, n)).toISOString().slice(0, 10) }));

  it.each([[[31]], [[12, 19]], [[14, 17]], [[7, 14, 10]], [[7, 7, 7, 10]]])('accepts %o', (days) => {
    expect(ruleNotices(lengths(...days), entitled)).toEqual([]);
  });

  it('warns about short periods, odd blocks, too many periods and too many days', () => {
    expect(ruleNotices(lengths(3), entitled)[0]).toContain('menys de 7 dies');
    expect(ruleNotices(lengths(8, 9, 14), entitled)[0]).toContain('de 7, 14 o 21 dies');
    expect(ruleNotices(lengths(7, 7, 7, 7, 7), entitled)).toEqual([
      'Té 5 períodes: el màxim són 4.',
      'Té 4 dies més dels 31 que li toquen.',
    ]);
  });

  it('allows one extra block for the AA days', () => {
    expect(ruleNotices(lengths(7, 7, 7, 10, 10), { entitledDays: 41, carriedDays: 10 })).toEqual([]);
  });

  it('warns when the periods of a person overlap', () => {
    const notices = ruleNotices([period('a', '2027-08-01', '2027-08-14'), period('a', '2027-08-14', '2027-08-20')], entitled);
    expect(notices[0]).toContain('se solapen');
  });
});

describe('buildVacationsView', () => {
  it('lists active people of the House and of shared posts with their days', () => {
    const v = view(
      [period('Nit1', '2027-08-01', '2027-08-14', 'accepted'), period('Nit1', '2027-09-01', '2027-09-07')],
      new Map([['Nit1', { vacationDays: 31, carriedDays: 3, surplusMinutes: 0 }]]),
    );
    expect(v.rows.map((r) => r.person.id)).toEqual(['Nit1', 'Nit2', 'Pedagoga', 'Referent']);
    expect(rowOf(v, 'Nit1')).toMatchObject({ entitledDays: 34, acceptedDays: 14, requestedDays: 7, leftDays: 13 });
    expect(v).toMatchObject({ pending: 1, coincidenceWeeks: 0, peopleWithDaysLeft: 4 });
  });

  it('warns both people, stronger when their posts are incompatible', () => {
    const v = view([
      period('Nit1', '2027-08-02', '2027-08-15', 'accepted'),
      period('Nit2', '2027-08-15', '2027-08-21'),
      period('Referent', '2027-08-10', '2027-08-16'),
    ]);
    expect(rowOf(v, 'Nit2').periods[0].coincidences).toEqual([
      'Coincideix amb Nit1 (Educadora de nit) el 15/08: aquests llocs no haurien de coincidir.',
      'Coincideix amb Referent (Educadora referent) del 15/08 al 16/08.',
    ]);
    expect(rowOf(v, 'Nit1').periods[0].coincidences).toHaveLength(2);
  });

  it('counts coincidence weeks, open while a request waits and decided once accepted', () => {
    const at = (status: VacationStatus) =>
      view([period('Nit1', '2027-08-02', '2027-08-08', 'accepted'), period('Referent', '2027-08-08', '2027-08-14', status)]);
    const open = at('requested').weeks.filter((w) => w.coincidence);
    expect(open).toEqual([{ startsOn: '2027-08-02', endsOn: '2027-08-08', maxOff: 2, names: ['Nit1', 'Referent'], coincidence: 'open' }]);
    expect(at('accepted').weeks.find((w) => w.coincidence)?.coincidence).toBe('decided');
  });

  it('does not count two people off on different days of a week as a coincidence', () => {
    const v = view([period('Nit1', '2027-08-02', '2027-08-04'), period('Referent', '2027-08-05', '2027-08-08')]);
    expect(v.coincidenceWeeks).toBe(0);
  });
});

describe('checkPeriod', () => {
  const v = view([period('Nit1', '2027-08-02', '2027-08-15')]);
  const base = { personId: 'Nit1', periodId: null, year: 2027 };

  it('blocks only dates that make no sense', () => {
    expect(checkPeriod(v.rows, { ...base, startsOn: '2027-08-10', endsOn: '2027-08-01' }).error).toContain('abans del primer');
    expect(checkPeriod(v.rows, { ...base, startsOn: '2026-12-31', endsOn: '2027-01-10' }).error).toContain('entre el 01/01/2027 i el 31/01/2028');
    expect(checkPeriod(v.rows, { ...base, startsOn: '2028-01-25', endsOn: '2028-01-31' }).error).toBeNull();
  });

  it('says how many days would be left, counting the edited period once', () => {
    expect(checkPeriod(v.rows, { ...base, startsOn: '2027-10-04', endsOn: '2027-10-10' }).summary).toBe(
      '1 setmana (7 dies). En total en tindria 21 de 31: en queden 10 per demanar.',
    );
    expect(checkPeriod(v.rows, { ...base, periodId: 'Nit1-2027-08-02', startsOn: '2027-08-09', endsOn: '2027-08-22' })).toEqual({
      error: null,
      notices: [],
      summary: '2 setmanes (14 dies). En total en tindria 14 de 31: en queden 17 per demanar.',
    });
  });

  it('warns about a coincidence without an error', () => {
    const check = checkPeriod(v.rows, { ...base, personId: 'Nit2', startsOn: '2027-08-09', endsOn: '2027-08-15' });
    expect(check.error).toBeNull();
    expect(check.notices[0]).toContain('no haurien de coincidir');
  });
});

it('formatLength', () => {
  expect([1, 7, 10, 14].map(formatLength)).toEqual(['1 dia', '1 setmana (7 dies)', '10 dies', '2 setmanes (14 dies)']);
});

describe('permits and sick leave', () => {
  const away = (personId: string, kind: AwayRecord['kind'], startsOn: string, endsOn: string | null): AwayRecord => ({ id: `${personId}-${kind}`, personId, kind, startsOn, endsOn });

  it('warns on a vacation that coincides with an absence, saying which kind', () => {
    const v = view([period('Nit2', '2027-05-17', '2027-05-23')], undefined, [away('Nit1', 'permit', '2027-05-10', '2027-05-24'), away('Referent', 'sick', '2027-05-20', '2027-05-21')]);
    expect(rowOf(v, 'Nit2').periods[0].coincidences).toEqual([
      'Coincideix amb Nit1 (Educadora de nit), permís del 17/05 al 23/05: aquests llocs no haurien de coincidir.',
      'Coincideix amb Referent (Educadora referent), baixa del 20/05 al 21/05.',
    ]);
  });

  it("warns when the person's own absence falls on the vacation", () => {
    const v = view([period('Nit1', '2027-05-17', '2027-05-23')], undefined, [away('Nit1', 'permit', '2027-05-10', '2027-05-18')]);
    expect(rowOf(v, 'Nit1').periods[0].coincidences).toEqual(['Aquests dies ja té permís del 17/05 al 18/05.']);
    expect(v.coincidenceWeeks).toBe(0);
  });

  it('counts an absence with no last day up to 30 days after today', () => {
    const sick = [away('Nit1', 'sick', '2027-04-05', null)];
    const near = view([period('Referent', '2027-05-10', '2027-05-16')], undefined, sick);
    expect(rowOf(near, 'Referent').periods[0].coincidences).toEqual(['Coincideix amb Nit1 (Educadora de nit), baixa des del 10/05.']);
    const far = view([period('Referent', '2027-08-02', '2027-08-15')], undefined, sick);
    expect(rowOf(far, 'Referent').periods[0].coincidences).toEqual([]);
  });

  it('counts absences in the people off each week; a coincidence needs someone on vacation', () => {
    const absences = [away('Nit1', 'permit', '2027-05-10', '2027-05-16'), away('Referent', 'sick', '2027-05-10', '2027-05-16')];
    const week = (v: ReturnType<typeof view>) => v.weeks.find((w) => w.startsOn === '2027-05-10');
    expect(week(view([], undefined, absences))).toMatchObject({ maxOff: 2, coincidence: null });
    expect(week(view([period('Pedagoga', '2027-05-10', '2027-05-16')], undefined, absences))).toMatchObject({ maxOff: 3, coincidence: 'open' });
    expect(week(view([period('Pedagoga', '2027-05-10', '2027-05-16', 'accepted')], undefined, absences))).toMatchObject({ coincidence: 'decided' });
  });

  it('never passes on the type of a permit', () => {
    const permit = { ...away('Nit1', 'permit', '2027-05-10', '2027-05-24'), permitType: 'marriage' };
    expect(JSON.stringify(view([period('Nit2', '2027-05-17', '2027-05-23')], undefined, [permit]))).not.toMatch(/marriage|permitType/);
  });

  it('leaves the vacation days as they were', () => {
    expect(rowOf(view([], undefined, [away('Nit1', 'permit', '2027-05-10', '2027-05-24')]), 'Nit1')).toMatchObject({ requestedDays: 0, leftDays: 31 });
  });
});
