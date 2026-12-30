import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import type { AwayRecord } from '@/lib/absence-kinds';
import type { PersonRecord } from '@/lib/team';
import { buildVacationsView } from '@/lib/vacations';
import { VacancesStats } from './vacances-stats';

const person = (id: string, postKey: string): PersonRecord => ({ id, fullName: id, house: 'paulo-freire', postKey, seat: 1, startedOn: null, active: true });
const permit = (personId: string): AwayRecord => ({ id: personId, personId, kind: 'permit', startsOn: '2027-05-10', endsOn: '2027-05-14' });
const summary = (absences: AwayRecord[]) => {
  const people = [person('Roger', 'et'), person('Pol', 'ct')];
  render(<VacancesStats view={buildVacationsView({ house: 'paulo-freire', year: 2027, people, openings: new Map(), periods: [], absences, today: '2027-04-12' })} />);
  return screen.getByRole('region', { name: 'Resum' });
};

it('does not say that two people are never away at once when two are on leave', () => {
  expect(summary([permit('Roger'), permit('Pol')])).toHaveTextContent('CapNingú fa vacances quan falta algú altre');
});

it('says so when it is true', () => {
  expect(summary([permit('Roger')])).toHaveTextContent('CapMai hi ha dues persones fora alhora');
});
