## Why

The director is testing the app with her real team and cannot enter vacations. She negotiates the 2027 plan in January and it closes on 15 February. She also asked to see only 2027.

## What Changes

- New section Vacances (`/<house>/vacances`): record, change, accept and delete vacation periods, with a calendar of the year and a list per person. Coincidences and FASI's period rules are warnings, never blocks.
- Saldos shows the accepted vacation days and the days left.
- The app shows only the years listed in code (2027). The year switcher is hidden while there is one.
- Vacation colour changes from terracotta to green, as the director asked (#7).

## Non-goals

- Locking the plan, dragging bars, suggested dates, accepting several requests at once, editing the maximum of people off.
- Warning when an AP recuperable is joined to a vacation (FPOL32 §2).
- Public holidays of 2027 (#12).

## Personal data (GDPR)

New data: the dates and status of each vacation period per person. No reason, no health data. Stored in Supabase EU, director-only access; deleting removes the row, and periods go with the person (cascade).

## Capabilities

### New Capabilities
- `vacation-periods`: vacation periods per person and year, their warnings and the Vacances page.

### Modified Capabilities
- `ap-balances`: accepted vacation days on Saldos, and the years shown.
- `house-context`: Vacances becomes available.

## Impact

One additive migration (enum `vacation_status`, table `vacation_periods`); no existing table or row changes. No new dependencies.
