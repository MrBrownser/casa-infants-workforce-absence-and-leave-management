import { notFound } from 'next/navigation';
import { SaldosBoard } from '@/components/saldos/saldos-board';
import { requireDirector } from '@/lib/auth';
import { todayInMadrid } from '@/lib/dates';
import { findHouseBySlug } from '@/lib/houses';
import { pickYear } from '@/lib/years';
import { getSaldos } from '@/server/saldos';
import { getShownYears } from '@/server/years';

/** `?year=<yyyy>` picks the year among those the app shows (src/lib/years.ts); `?person=<id>` opens a person's details. */
export async function SaldosContent({
  params,
  searchParams,
}: Readonly<{
  params: Promise<{ house: string }>;
  searchParams: Promise<{ year?: string | string[]; person?: string | string[] }>;
}>) {
  await requireDirector();
  const { house: slug } = await params;
  const house = findHouseBySlug(slug);
  if (!house) notFound();

  const { year: yearParam, person } = await searchParams;
  const years = await getShownYears(house.slug);
  const view = await getSaldos(house.slug, pickYear(yearParam, todayInMadrid(), years));

  return (
    <SaldosBoard
      houseSlug={house.slug}
      houseName={house.name}
      years={years}
      view={view}
      personId={typeof person === 'string' ? person : null}
    />
  );
}
