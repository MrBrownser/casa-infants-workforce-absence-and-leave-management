## 1. Rules
- [x] 1.1 `src/lib/permits.ts`: types, days, working-day count, proposed last day, with tests
- [x] 1.2 `src/lib/absences.ts`: gaps in cover, clipping, form check, groups and view, with tests
- [x] 1.3 `src/lib/absence-schemas.ts`: form schemas shared with the server, with tests

## 2. Data
- [x] 2.1 Additive migration (two tables, CHECKs, RLS) and Prisma models; RLS and constraint tests
- [x] 2.2 Store with one transaction per write, and the query without the type for Vacances, with tests
- [x] 2.3 Director-gated read and Server Functions, with tests for access, House and input
- [x] 2.4 Fictional absences in the dev seed; both tables in the counts and RLS check of the restore drill in CI
- [x] 2.5 Check on a seeded local database that existing rows do not change

## 3. Screens
- [x] 3.1 `leave-permit` tokens, light and dark, and `DESIGN.md`
- [x] 3.2 Absències in the navigation, and its page: uncovered block, three groups, empty states
- [x] 3.3 Form: kind, type, dates, live warnings, cover by stretches; delete and "Desfés"; component tests
- [x] 3.4 Vacances: absences in coincidences, calendar and weekly count, with tests

## 4. Close
- [x] 4.1 Browser check of recording a permit by tapping, on desktop and at 360 px
- [x] 4.2 `AGENTS.md`, `docs/domain.md` §6, `docs/operations.md`, director feedback and prototype README; remove Permits from `openspec/backlog.md`
- [x] 4.3 Lint, typecheck, tests and build; `openspec validate absences --strict`; PR to `dev`
