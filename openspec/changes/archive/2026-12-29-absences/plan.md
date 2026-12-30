# Absències first version: plan

**Goal:** let the director record permits and sick leave, and see which days nobody covers.

**Order:** rules first, as pure functions with tests written before the code; then migration, store and Server Functions; then the page; Vacances last, once the absences query exists. Tasks are in `tasks.md`, decisions in `design.md`.

**Where things go**

| Piece | File | Follows |
|---|---|---|
| Types and days | `src/lib/permits.ts` | `src/lib/rules.ts` |
| Rules and view | `src/lib/absences.ts` | `src/lib/vacations.ts` |
| Schemas | `src/lib/absence-schemas.ts` | `src/lib/vacation-schemas.ts` |
| Store, read | `src/server/absences-store.ts`, `src/server/absencies.ts` | `vacations-store.ts`, `vacances.ts` |
| Route, writes | `src/app/(app)/[house]/absencies/` | `[house]/vacances/` |
| UI | `src/components/absencies/` | `src/components/vacances/` |

**Checks:** after each group, `npm test`, `npm run typecheck` and `npm run lint`. The migration runs on a throwaway local PostgreSQL, never on staging. Commits follow the task groups.
