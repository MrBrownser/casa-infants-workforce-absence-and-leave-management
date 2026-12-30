import { describe, expect, it } from 'vitest';
import { addAbsenceSchema, toFormInput, type AbsenceFormInput } from './absence-schemas';

const ROGER = '0b6f2a52-1c4e-4f7a-9a51-2f3d7c1e8a90';
const POL = '1c7a3b63-2d5f-4a8b-8b62-3e4f8d2f9ba1';
const input = (over: Partial<AbsenceFormInput> = {}): AbsenceFormInput => ({
  personId: ROGER, kind: 'permit', permitType: 'marriage', startsOn: '10/05/2027', endsOn: '24/05/2027', openEnded: false, coverNotNeeded: false, covers: [], ...over,
});
const stretch = (over: Partial<AbsenceFormInput['covers'][number]> = {}) => ({ who: POL, name: '', startsOn: '10/05/2027', endsOn: '16/05/2027', ...over });
const issues = (value: unknown) => addAbsenceSchema.safeParse(value).error?.issues.map((i) => [i.path.join('.'), i.message]);

describe('addAbsenceSchema', () => {
  it('reads a permit with a person and a typed name covering', () => {
    expect(addAbsenceSchema.parse(input({ covers: [stretch(), stretch({ who: 'other', name: ' Júlia R. ', startsOn: '17/05/2027', endsOn: '' })] }))).toEqual({
      personId: ROGER, kind: 'permit', permitType: 'marriage', startsOn: '2027-05-10', endsOn: '2027-05-24', coverNotNeeded: false,
      covers: [
        { personId: POL, name: null, startsOn: '2027-05-10', endsOn: '2027-05-16' },
        { personId: null, name: 'Júlia R.', startsOn: '2027-05-17', endsOn: '2027-05-24' },
      ],
    });
  });

  it('keeps a sick leave without type and with no last day', () => {
    expect(addAbsenceSchema.parse(input({ kind: 'sick', permitType: '', endsOn: '', openEnded: true, covers: [stretch({ endsOn: '' })] }))).toMatchObject({
      kind: 'sick', permitType: null, endsOn: null, covers: [{ endsOn: null }],
    });
  });

  it('ignores the stretches when no cover is needed, finished or not', () => {
    const covers = [{ who: '', name: '', startsOn: '10/05', endsOn: '' }];
    expect(addAbsenceSchema.parse(input({ coverNotNeeded: true, covers })).covers).toEqual([]);
    expect(addAbsenceSchema.safeParse(input({ covers })).success).toBe(false);
    for (const junk of [null, undefined, 'x', []]) expect(addAbsenceSchema.safeParse(junk).success).toBe(false);
  });

  it('reads back a stored absence unchanged, so a change can be undone', () => {
    const stored = {
      personId: ROGER, kind: 'sick' as const, permitType: null, startsOn: '2027-04-05', endsOn: null, coverNotNeeded: false,
      covers: [{ personId: null, name: 'Júlia R.', startsOn: '2027-04-05', endsOn: null }, { personId: POL, name: null, startsOn: '2027-04-06', endsOn: '2027-04-07' }],
    };
    expect(addAbsenceSchema.parse(toFormInput({ ...stored, id: 'x', covers: stored.covers.map((c) => ({ ...c, label: 'x', active: true })) }))).toEqual(stored);
  });

  it('refuses a type on a sick leave and a permit without a known type', () => {
    expect(issues(input({ kind: 'sick' }))).toEqual([['permitType', 'Una baixa no porta tipus.']]);
    expect(issues(input({ permitType: '' }))).toEqual([['permitType', 'Tria el tipus de permís.']]);
    expect(issues(input({ permitType: 'gone' }))).toEqual([['permitType', 'Tria el tipus de permís.']]);
  });

  it('refuses dates that make no sense', () => {
    expect(issues(input({ endsOn: '09/05/2027' }))).toEqual([['endsOn', "L'últim dia no pot ser abans del primer."]]);
    expect(issues(input({ endsOn: '' }))).toEqual([['endsOn', 'Escriu la data com dd/mm/aaaa.']]);
    expect(issues(input({ startsOn: '31/02/2027' }))).toEqual([['startsOn', 'Escriu la data com dd/mm/aaaa.']]);
    expect(issues(input({ startsOn: '10/05/1927' }))).toEqual([['startsOn', 'Escriu la data com dd/mm/aaaa.']]);
  });

  it('asks who covers each stretch', () => {
    expect(issues(input({ covers: [stretch({ who: '' })] }))).toEqual([['covers.0.who', 'Tria qui cobreix o treu el tram.']]);
    expect(issues(input({ covers: [stretch({ who: 'other', name: '  ' })] }))).toEqual([['covers.0.name', 'Escriu el nom.']]);
    expect(issues(input({ covers: [stretch({ who: ROGER })] }))).toEqual([['covers.0.who', 'Tria una altra persona: aquesta és fora.']]);
    expect(issues(input({ covers: [stretch({ name: 'x'.repeat(81), who: 'other' })] }))?.[0][0]).toBe('covers.0.name');
  });

  it('shortens the stretches to the absence, and drops them when no cover is needed', () => {
    expect(addAbsenceSchema.parse(input({ endsOn: '12/05/2027', covers: [stretch(), stretch({ startsOn: '13/05/2027' })] })).covers).toMatchObject([{ endsOn: '2027-05-12' }]);
    expect(addAbsenceSchema.parse(input({ coverNotNeeded: true, covers: [stretch()] })).covers).toEqual([]);
  });
});
