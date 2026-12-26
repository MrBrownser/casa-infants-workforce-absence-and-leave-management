import { notFound } from 'next/navigation';
import { VacancesBoard } from '@/components/vacances/vacances-board';
import { requireDirector } from '@/lib/auth';
import { todayInMadrid } from '@/lib/dates';
import { findHouseBySlug } from '@/lib/houses';
import { pickYear } from '@/lib/years';
import { getVacations } from '@/server/vacances';
import { getShownYears } from '@/server/years';

/** `?year=<yyyy>` picks the year among those the app shows (src/lib/years.ts). */
export async function VacancesContent({
  params,
  searchParams,
}: Readonly<{
  params: Promise<{ house: string }>;
  searchParams: Promise<{ year?: string | string[] }>;
}>) {
  await requireDirector();
  const { house: slug } = await params;
  const house = findHouseBySlug(slug);
  if (!house) notFound();

  const { year } = await searchParams;
  const years = await getShownYears(house.slug);
  const view = await getVacations(house.slug, pickYear(year, todayInMadrid(), years));
  return <VacancesBoard houseSlug={house.slug} houseName={house.name} years={years} view={view} />;
}
