# Verification

- **Migration on existing data** (local Postgres 14): applied it to a seeded database. Row counts and checksums of `houses`, `people`, `person_years`, `aps` and `vacation_periods` were identical before and after. No drift against `schema.prisma`. RLS is on for both new tables. The CHECKs rejected a type on a sick leave, a permit without a type, reversed dates, a blank name, a stretch with both a person and a name, and one with neither.
- **Automated:** lint, typecheck, Vitest (506 tests), `next build` with placeholder keys and `openspec validate --all` pass.
- **Browser** (Chromium, 1280 and 360 px, local database with fictional people, sign-in stubbed in a throwaway copy): example permit recorded by tapping, including both calendars; last day proposed; cover for the first week; rest flagged; undo; uncovered days covered with a typed name; delete and undo with both stretches; coincidence shown on Vacances and in the form; no permit type in the HTML of Vacances; five tabs fit at 360 px; no console errors.
- **Not checked:** the deployed apps, real sign-in, a real phone, the restore drill (runs in CI).
