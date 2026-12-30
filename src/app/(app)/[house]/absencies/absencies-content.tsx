import { notFound } from 'next/navigation';
import { AbsencesBoard } from '@/components/absencies/absences-board';
import { requireDirector } from '@/lib/auth';
import { findHouseBySlug } from '@/lib/houses';
import { getAbsences } from '@/server/absencies';

export async function AbsencesContent({ params }: Readonly<{ params: Promise<{ house: string }> }>) {
  await requireDirector();
  const { house: slug } = await params;
  const house = findHouseBySlug(slug);
  if (!house) notFound();
  return <AbsencesBoard houseSlug={house.slug} houseName={house.name} view={await getAbsences(house.slug)} />;
}
