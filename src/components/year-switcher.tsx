import Link from 'next/link';
import { YEARS } from '@/lib/years';
import { cn } from '@/lib/utils';

/** The years the app shows, kept in the URL (`?year=`). Nothing to choose while there is only one. */
export function YearSwitcher({
  year,
  hrefOf,
  years = YEARS,
}: Readonly<{ year: number; hrefOf: (year: number) => string; years?: readonly number[] }>) {
  if (years.length < 2) return null;
  return (
    <nav aria-label="Any" className="inline-flex self-start rounded-lg border border-border bg-background p-0.5">
      {years.map((y) => (
        <Link
          key={y}
          href={hrefOf(y)}
          scroll={false}
          aria-current={y === year ? 'page' : undefined}
          className={cn(
            'inline-flex min-h-9 items-center rounded-md px-3 text-sm font-medium tabular-nums transition-colors duration-150 ease-out',
            y === year ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {y}
        </Link>
      ))}
    </nav>
  );
}
