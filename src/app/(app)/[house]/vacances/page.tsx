import type { Metadata } from 'next';
import { Suspense } from 'react';
import { VacancesContent } from './vacances-content';

export const metadata: Metadata = {
  title: "Vacances · Casa d'Infants",
};

// Everything that reads the request is inside <Suspense>, as on Saldos (AGENTS.md).
export default function VacancesPage(
  props: Readonly<{
    params: Promise<{ house: string }>;
    searchParams: Promise<{ year?: string | string[] }>;
  }>,
) {
  return (
    <main className="mx-auto flex max-w-[1280px] flex-col gap-8 px-4 py-10 sm:px-8">
      <Suspense fallback={<p className="text-muted-foreground">Carregant les vacances…</p>}>
        <VacancesContent {...props} />
      </Suspense>
    </main>
  );
}
