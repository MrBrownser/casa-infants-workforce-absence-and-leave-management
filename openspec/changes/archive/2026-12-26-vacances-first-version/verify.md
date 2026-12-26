# Verification

- **Migration on existing data** (local Postgres 16): applied the three previous migrations, loaded 20 people, 8 yearly balances and 19 APs, then applied this one. Row counts, a hash of every row, columns and constraints of `houses`, `people`, `person_years` and `aps` were identical before and after. No drift against `schema.prisma`. The date CHECK rejects a reversed range and dates outside the window. RLS is on.
- **Automated:** lint, typecheck, Vitest and `next build` pass.
- **Browser** (Chromium, 1280 and 390 px, local database, sign-in stubbed because no Clerk keys were available): record with a coincidence, accept, undo, delete, undo; Saldos shows accepted days; `?year=2026` shows 2027; no horizontal scroll on mobile.
- **Not checked:** the deployed apps, real sign-in, and whether staging has data saved under 2026.
