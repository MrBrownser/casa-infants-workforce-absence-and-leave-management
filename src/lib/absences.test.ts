import { describe, expect, it } from 'vitest';
import { buildAbsencesView, checkAbsence, clipCovers, coverGaps, coverNotices, gapText, type Absence, type AbsenceDraft, type NamedCover, type VacationRange } from './absences';
import type { PersonRecord } from './team';

const TODAY = '2027-04-12';
const person = (id: string, postKey: string, over: Partial<PersonRecord> = {}): PersonRecord => ({
  id, fullName: id, house: 'paulo-freire', postKey, seat: 1, startedOn: null, active: true, ...over,
});
const people = [
  person('Tardes', 'et'),
  person('FamiliarTardes', 'tft'),
  person('Nit', 'en'),
  person('Corretorn', 'ct'),
  person('Pedagoga', 'pdg', { house: null }),
  person('Antiga', 'er', { active: false }),
  person('Altra', 'er', { house: 'carme-aymerich' }),
];
const cover = (personId: string | null, startsOn: string, endsOn: string | null, name: string | null = null): NamedCover => ({
  personId, name, startsOn, endsOn, label: personId ?? name ?? '', active: personId !== 'Antiga',
});
const absence = (personId: string, startsOn: string, endsOn: string | null, over: Partial<Absence> = {}): Absence => ({
  id: `${personId}-${startsOn}`, personId, kind: 'permit', permitType: 'marriage', startsOn, endsOn, coverNotNeeded: false, covers: [], ...over,
});
const vacation = (personId: string, startsOn: string, endsOn: string, accepted = true) => ({ personId, startsOn, endsOn, accepted });
const view = (
  absences: Absence[] = [],
  vacations: VacationRange[] = [],
  elsewhere: Partial<Pick<Parameters<typeof buildAbsencesView>[0], 'awayElsewhere' | 'coveringElsewhere'>> = {},
) => buildAbsencesView({ house: 'paulo-freire', today: TODAY, people, absences, vacations, awayElsewhere: [], coveringElsewhere: [], ...elsewhere });
const uncovered = (v: ReturnType<typeof view>) => v.uncovered.map(({ row, gap }) => [row.person.id, gapText(gap)]);
const WEDDING = { startsOn: '2027-05-10', endsOn: '2027-05-24' };

describe('coverGaps', () => {
  it('finds the days nobody covers: before, between and after', () => {
    expect(coverGaps(WEDDING, [])).toEqual([WEDDING]);
    expect(coverGaps(WEDDING, [cover('a', '2027-05-19', '2027-05-20'), cover('b', '2027-05-12', '2027-05-16')])).toEqual([
      { startsOn: '2027-05-10', endsOn: '2027-05-11' },
      { startsOn: '2027-05-17', endsOn: '2027-05-18' },
      { startsOn: '2027-05-21', endsOn: '2027-05-24' },
    ]);
  });

  it('accepts stretches that overlap or go past the absence', () => {
    expect(coverGaps(WEDDING, [cover('a', '2027-05-01', '2027-05-20'), cover('b', '2027-05-12', '2027-05-14'), cover('c', '2027-05-21', null)])).toEqual([]);
  });

  it('runs until the person is back when there is no last day', () => {
    const open = { startsOn: '2027-04-08', endsOn: null };
    expect(coverGaps(open, [])).toEqual([open]);
    expect(coverGaps(open, [cover('a', '2027-04-08', '2027-04-20')])).toEqual([{ startsOn: '2027-04-21', endsOn: null }]);
    expect(coverGaps(open, [cover('a', '2027-04-10', null)])).toEqual([{ startsOn: '2027-04-08', endsOn: '2027-04-09' }]);
  });

  it('reads well', () => {
    expect(gapText({ startsOn: '2027-05-17', endsOn: '2027-05-24' })).toBe('falta cobrir del 17/05 al 24/05 (8 dies)');
    expect(gapText({ startsOn: '2027-05-17', endsOn: '2027-05-17' })).toBe('falta cobrir el 17/05 (1 dia)');
    expect(gapText({ startsOn: '2027-04-08', endsOn: null })).toBe('falta cobrir des del 08/04');
  });
});

it('clipCovers keeps the stretches inside the absence and drops the rest', () => {
  const shorter = { startsOn: '2027-05-10', endsOn: '2027-05-20' };
  expect(clipCovers(shorter, [cover('a', '2027-05-10', '2027-05-24'), cover('b', '2027-05-21', '2027-05-24'), cover('c', '2027-05-12', null)])).toMatchObject([
    { personId: 'a', startsOn: '2027-05-10', endsOn: '2027-05-20' },
    { personId: 'c', startsOn: '2027-05-12', endsOn: '2027-05-20' },
  ]);
});

describe('buildAbsencesView', () => {
  const ids = (rows: { absence: Absence }[]) => rows.map((row) => row.absence.id);

  it('groups by today, with former members under the past ones', () => {
    const v = view([
      absence('Tardes', '2027-05-10', '2027-05-24'),
      absence('Nit', '2027-04-05', null, { kind: 'sick', permitType: null }),
      absence('Pedagoga', '2027-04-12', '2027-04-12'),
      absence('Corretorn', '2027-04-01', '2027-04-11'),
      absence('Antiga', '2027-04-01', null),
      absence('Altra', '2027-04-12', '2027-04-12'),
    ]);
    expect(ids(v.now)).toEqual(['Nit-2027-04-05', 'Pedagoga-2027-04-12']);
    expect(ids(v.next)).toEqual(['Tardes-2027-05-10']);
    expect(ids(v.past).sort()).toEqual(['Antiga-2027-04-01', 'Corretorn-2027-04-01']);
    expect(v.people.map((p) => p.person.id)).toEqual(['Corretorn', 'FamiliarTardes', 'Nit', 'Pedagoga', 'Tardes']);
  });

  it('lists what is uncovered from today on, unless no cover is needed', () => {
    const v = view([
      absence('Tardes', '2027-05-10', '2027-05-24', { covers: [cover('Corretorn', '2027-05-10', '2027-05-16')] }),
      absence('Nit', '2027-04-08', null),
      absence('Pedagoga', '2027-05-01', '2027-05-02', { coverNotNeeded: true }),
      absence('FamiliarTardes', '2027-04-01', '2027-04-20', { covers: [cover('Corretorn', '2027-04-05', '2027-04-20')] }),
      absence('Antiga', '2027-04-08', null),
      absence('Corretorn', '2027-04-01', '2027-04-02'),
    ]);
    expect(uncovered(v)).toEqual([
      ['Nit', 'falta cobrir des del 08/04'],
      ['Tardes', 'falta cobrir del 17/05 al 24/05 (8 dies)'],
    ]);
  });
});

describe('days whoever covers is not there', () => {
  const covered = (personId: string) => absence('Tardes', '2027-05-10', '2027-05-24', { covers: [cover(personId, '2027-05-10', '2027-05-24')] });

  it('are uncovered again: absences and accepted vacations, not requested ones', () => {
    const sick = absence('Corretorn', '2027-05-12', '2027-05-14', { kind: 'sick', permitType: null, coverNotNeeded: true });
    const v = view([covered('Corretorn'), sick], [vacation('Corretorn', '2027-05-20', '2027-05-30'), vacation('Corretorn', '2027-05-17', '2027-05-18', false)]);
    expect(uncovered(v)).toEqual([
      ['Tardes', 'falta cobrir del 12/05 al 14/05 (3 dies)'],
      ['Tardes', 'falta cobrir del 20/05 al 24/05 (5 dies)'],
    ]);
    expect(v.next[0].covered.map((c) => [c.startsOn, c.endsOn])).toEqual([
      ['2027-05-10', '2027-05-11'],
      ['2027-05-15', '2027-05-19'],
    ]);
  });

  it('are uncovered until the end when nobody knows when that person returns', () => {
    const sick = absence('Corretorn', '2027-04-05', null, { kind: 'sick', permitType: null, coverNotNeeded: true });
    const v = view([covered('Corretorn'), sick]);
    expect(uncovered(v)).toEqual([['Tardes', 'falta cobrir del 10/05 al 24/05 (15 dies)']]);
    // The form gives the reason, also past the 30 days that count for coincidences.
    expect(coverNotices(v, { id: 'Tardes-2027-05-10', ...WEDDING }, cover('Corretorn', '2027-05-20', '2027-05-24'))).toEqual(['També és fora: baixa del 20/05 al 24/05.']);
    // And recording that leave warns about it.
    const draft = { id: null, personId: 'Corretorn', kind: 'sick' as const, permitType: null, registeredOn: null, startsOn: '2027-04-05', endsOn: null };
    const later = absence('Tardes', '2027-06-07', '2027-06-08', { covers: [cover('Corretorn', '2027-06-07', '2027-06-08')] });
    expect(checkAbsence(view([later]), draft).notices).toEqual(['Cobreix Tardes del 07/06 al 08/06: caldrà que ho faci algú altre.']);
  });

  it('are uncovered from today on when that person has left the team', () => {
    expect(uncovered(view([covered('Antiga')]))).toEqual([['Tardes', 'falta cobrir del 10/05 al 24/05 (15 dies)']]);
    const started = absence('Tardes', '2027-04-05', '2027-04-20', { covers: [cover('Antiga', '2027-04-05', '2027-04-20')] });
    expect(uncovered(view([started]))).toEqual([['Tardes', 'falta cobrir del 12/04 al 20/04 (9 dies)']]);
    const over = absence('Tardes', '2027-04-01', '2027-04-05', { covers: [cover('Antiga', '2027-04-01', '2027-04-05')] });
    expect(view([over]).past[0].covered).toHaveLength(1);
  });

  it('are uncovered when that person moved to the other House and is away', () => {
    const awayElsewhere = [{ id: 'z', personId: 'Altra', kind: 'sick' as const, startsOn: '2027-05-20', endsOn: null }];
    const v = view([covered('Altra')], [], { awayElsewhere });
    expect(uncovered(v)).toEqual([['Tardes', 'falta cobrir del 20/05 al 24/05 (5 dies)']]);
    expect(coverNotices(v, { id: 'x', ...WEDDING }, cover('Altra', '2027-05-10', '2027-05-24'))).toEqual(['També és fora: baixa del 20/05 al 24/05.', 'Ja cobreix Tardes del 10/05 al 24/05.']);
  });
});

describe('checkAbsence', () => {
  const draft = (over: Partial<AbsenceDraft> = {}): AbsenceDraft => ({
    id: null, personId: 'Tardes', kind: 'permit', permitType: 'marriage', registeredOn: null, ...WEDDING, ...over,
  });

  it('accepts the wedding permit and says how long it is', () => {
    expect(checkAbsence(view(), draft())).toEqual({ error: null, notices: [], summary: "15 dies. L'últim dia és dilluns." });
  });

  it('only stops dates that make no sense', () => {
    expect(checkAbsence(view(), draft({ endsOn: '2027-05-09' })).error).toBe("L'últim dia no pot ser abans del primer.");
  });

  it('warns about too many days, in the unit of the type', () => {
    expect(checkAbsence(view(), draft({ endsOn: '2027-05-26' })).notices).toEqual(['Són 17 dies naturals i el permís és de 15.']);
    expect(checkAbsence(view(), draft({ permitType: 'illness', endsOn: '2027-05-18' })).notices).toEqual(['Són 6 dies laborables i el permís és de 5.']);
    expect(checkAbsence(view(), draft({ permitType: 'death-family', endsOn: '2027-05-14' })).notices).toEqual([]);
    expect(checkAbsence(view(), draft({ permitType: 'duty', endsOn: '2027-07-24' })).notices).toEqual([]);
  });

  it('adds up marriage days split in blocks, but not those of an older marriage or the one being edited', () => {
    const first = absence('Tardes', '2027-02-01', '2027-02-07');
    expect(checkAbsence(view([first]), draft({ endsOn: '2027-05-16' })).notices).toEqual(['Ja en té 7 apuntats. El permís es fa seguit, si no heu acordat partir-lo.']);
    expect(checkAbsence(view([first]), draft()).notices).toEqual(['Ja en té 7 apuntats: amb aquests en serien 22, i el permís és de 15 dies naturals.']);
    expect(checkAbsence(view([absence('Tardes', '2025-02-01', '2025-02-15')]), draft()).notices).toEqual([]);
    expect(checkAbsence(view([absence('Tardes', '2027-05-10', '2027-05-24')]), draft({ id: 'Tardes-2027-05-10' })).notices).toEqual([]);
  });

  it('warns about another marriage permit when either has no last day', () => {
    const another = 'Ja en té un altre apuntat. El permís es fa seguit, si no heu acordat partir-lo.';
    expect(checkAbsence(view([absence('Tardes', '2027-02-01', null)]), draft({ startsOn: '2027-06-01', endsOn: '2027-06-07' })).notices).toContain(another);
    expect(checkAbsence(view([absence('Tardes', '2027-02-01', '2027-02-07')]), draft({ endsOn: null })).notices).toEqual([
      'Ja en té 7 apuntats. El permís es fa seguit, si no heu acordat partir-lo.',
    ]);
  });

  it('warns about who this person covers on those days, in either House', () => {
    const v = view([absence('Nit', '2027-05-01', '2027-05-12', { covers: [cover('Corretorn', '2027-05-01', '2027-05-12')] })], [], {
      coveringElsewhere: [{ absenceId: 'z', personId: 'Corretorn', absentName: 'Altra', startsOn: '2027-05-20', endsOn: null }],
    });
    const { notices } = checkAbsence(v, draft({ personId: 'Corretorn', kind: 'sick', permitType: null }));
    expect(notices.slice(0, 2)).toEqual([
      'Cobreix Nit del 10/05 al 12/05: caldrà que ho faci algú altre.',
      'Cobreix Altra del 20/05 al 24/05: caldrà que ho faci algú altre.',
    ]);
    expect(checkAbsence(v, draft()).notices.join()).not.toContain('Cobreix');
  });

  it('checks the year after the registration', () => {
    expect(checkAbsence(view(), draft({ registeredOn: '2027-05-01', endsOn: null })).notices).toEqual([]);
    expect(checkAbsence(view(), draft({ registeredOn: '2026-05-01', endsOn: null })).notices).toEqual(["Passa de l'any des del registre: es pot fer fins al 01/05/2027."]);
    expect(checkAbsence(view(), draft({ registeredOn: '2026-05-24' })).notices).toEqual([]);
    expect(checkAbsence(view(), draft({ registeredOn: '2026-05-20' })).notices).toEqual(["Passa de l'any des del registre: es pot fer fins al 20/05/2027."]);
    expect(checkAbsence(view(), draft({ registeredOn: '2027-05-11' })).notices).toEqual(['Comença abans de la data del registre (11/05/2027).']);
    expect(checkAbsence(view(), draft({ registeredOn: '2024-02-29', startsOn: '2025-02-20', endsOn: '2025-03-06' })).notices).toEqual([
      "Passa de l'any des del registre: es pot fer fins al 28/02/2025.",
    ]);
  });

  it('asks to review working days for shift workers', () => {
    expect(checkAbsence(view(), draft({ personId: 'Nit', permitType: 'move', endsOn: '2027-05-11' })).notices[0]).toContain('segons el seu torn');
    expect(checkAbsence(view(), draft({ personId: 'Nit' })).notices).toEqual([]);
  });

  it('warns about the own vacation and everyone else off, incompatible posts first', () => {
    const v = view(
      [absence('Nit', '2027-04-05', null, { kind: 'sick', permitType: null }), absence('Antiga', '2027-05-10', '2027-05-11')],
      [
        vacation('Tardes', '2027-05-24', '2027-05-30'),
        vacation('FamiliarTardes', '2027-05-17', '2027-05-23', false),
      ],
    );
    expect(checkAbsence(v, draft()).notices).toEqual([
      'Ja té vacances el 24/05.',
      'Coincideix amb FamiliarTardes (Treballadora familiar de tardes), vacances del 17/05 al 23/05: aquests llocs no haurien de coincidir.',
      'Coincideix amb Nit (Educadora de nit), baixa des del 10/05.',
    ]);
  });

  it('never talks about a permit on a sick leave', () => {
    const check = checkAbsence(view(), draft({ kind: 'sick', permitType: null, endsOn: '2027-07-24' }));
    expect(check).toEqual({ error: null, notices: [], summary: "76 dies. L'últim dia és dissabte." });
    expect(checkAbsence(view(), draft({ kind: 'sick', permitType: null, endsOn: null })).summary).toBeNull();
  });
});

describe('coverNotices', () => {
  const draft = { id: 'x', ...WEDDING };

  it('says when a stretch will be shortened or not saved', () => {
    expect(coverNotices(view(), draft, cover('Corretorn', '2027-05-10', '2027-05-30'))).toEqual(["Es desarà del 10/05 al 24/05, els dies de l'absència."]);
    expect(coverNotices(view(), draft, cover('Corretorn', '2027-06-10', '2027-06-30'))).toEqual(["Aquests dies queden fora de l'absència: no es desaran."]);
    expect(coverNotices(view(), draft, cover(null, '2027-05-10', null, 'Júlia'))).toEqual([]);
  });

  it('warns when that person is away or already covers someone else', () => {
    const v = view(
      [absence('Nit', '2027-05-01', '2027-05-12', { covers: [cover('Corretorn', '2027-05-01', '2027-05-12')] })],
      [vacation('Corretorn', '2027-05-20', '2027-05-30')],
    );
    expect(coverNotices(v, draft, cover('Corretorn', '2027-05-10', '2027-05-24'))).toEqual(['També és fora: vacances del 20/05 al 24/05.', 'Ja cobreix Nit del 10/05 al 12/05.']);
  });

  it('warns when that person covers in the other House or has left', () => {
    const coveringElsewhere = [{ absenceId: 'z', personId: 'Pedagoga', absentName: 'Altra', startsOn: '2027-05-20', endsOn: null }];
    expect(coverNotices(view([], [], { coveringElsewhere }), draft, cover('Pedagoga', '2027-05-10', '2027-05-24'))).toEqual(['Ja cobreix Altra del 20/05 al 24/05.']);
    const v = view([absence('Tardes', '2027-05-10', '2027-05-24', { id: 'x', covers: [cover('Antiga', '2027-05-10', '2027-05-24')] })]);
    expect(coverNotices(v, draft, cover('Antiga', '2027-05-10', '2027-05-24'))).toEqual(["Ja no és a l'equip: aquests dies falten per cobrir."]);
  });
});
