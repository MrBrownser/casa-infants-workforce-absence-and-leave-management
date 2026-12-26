## Context

See `brainstorm.md`. The staging database already holds real people, balances and APs.

## Decisions

- **D1. Table.** `vacation_periods` belongs to the person and has no House, as balances follow the person. `year` is the entitlement used; CHECKs keep the dates between 1 January and 31 January of the next year (AA days, #7). RLS enabled.
- **D2. Rules in one module.** `src/lib/vacations.ts` computes warnings for the page and the live form. The server checks only the dates, so no lock is needed: there is no limit two saves could break.
- **D3. Accepted periods do not move.** `updateVacation` refuses new dates for a period that stays accepted, in the `UPDATE` condition itself.
- **D4. Honey.** A week with a coincidence is honey while one of its requests waits for a decision and uses the warning tokens once all are accepted.
- **D5. Years.** `YEARS` in `src/lib/years.ts` plus the years with data of the House (`src/server/years-store.ts`); any other `?year=` falls back to 2027.

## Risks

- Anything saved under 2026 does not show when a page opens; the switcher appears so the director can find it.
- Previews share the dev database and never migrate: Vacances and Saldos fail on a preview until the change is merged into `dev`.
