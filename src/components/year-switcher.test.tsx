import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { YearSwitcher } from './year-switcher';

it('is hidden with one year and links every year when there are more', () => {
  const hrefOf = (year: number) => `/x?year=${year}`;
  const { container, rerender } = render(<YearSwitcher year={2027} hrefOf={hrefOf} years={[2027]} />);
  expect(container).toBeEmptyDOMElement();
  rerender(<YearSwitcher year={2027} hrefOf={hrefOf} years={[2027, 2028]} />);
  expect(screen.getByRole('link', { name: '2027' })).toHaveAttribute('aria-current', 'page');
  expect(screen.getByRole('link', { name: '2028' })).toHaveAttribute('href', '/x?year=2028');
});
