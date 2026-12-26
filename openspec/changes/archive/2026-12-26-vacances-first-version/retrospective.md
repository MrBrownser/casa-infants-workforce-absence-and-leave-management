# Retrospective: Vacances, first version

**Shipped** on 2026-12-26: `dev` with #46, staging with #48. Follow-up from phone testing: `date-picker` (#49).

- **Went well:** a small version with warnings only reached the director the same day. Comparing every existing row before and after the migration made it safe to promote over real data.
- **Went badly:** the `dev` deploy failed because its Supabase Free project was paused. Previews had passed, since they never touch the database to migrate. Nothing keeps the dev project awake: point an uptime monitor at its `/api/health`, or restore it in Supabase before merging.
- **Missed before review:** the emulated phone check filled dates by script and did not notice that a person only got a numeric keyboard. Check new forms by tapping, field by field.
- **Still open:** locking the plan, free two-period splits, the AP recuperable next to a vacation, public holidays of 2027 (#12).
