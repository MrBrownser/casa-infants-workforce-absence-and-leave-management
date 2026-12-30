## Why

The director has nowhere to record permits and sick leave, and needs it now. She already runs the real team in the app, so permits and sick leave go ahead of locking the vacation plan (#11). Today Vacances also misses these absences: it can show a week as free when someone is on leave.

## What Changes

- New section Absències (`/<house>/absencies`), between Vacances and El mes: record, change and delete permits and sick leave, grouped in "Ara són fora", "Properament" and "Acabades" (option A of `public/prototypes/absencies.html`).
- The last day can stay open ("Encara no se sap quan torna"). For a permit, the form proposes it from the type.
- Who covers is optional and goes by stretches of days: a person of the House or a typed name. The page lists on top the days nobody covers. This replaces the free text of #3.
- Permit types and their days live in one list in code.
- Vacances counts permits and sick leave in its coincidences and shows them in the calendar, as "Permís" or "Baixa".
- Everything only warns. Every change can be undone.

## Non-goals

- Assigning cover by shifts or hours, or proposing who should cover.
- Requests made by the team, and an approval step.
- Documents or notes of any kind.
- Permits of a few hours: an absence is made of whole days.
- Locking the vacation plan (#11), El mes and its printed sheet (#14).
- Taking absences off the vacation days, APs or hours in Saldos.
- The calendar view of option B.
- Automatic deletion after a retention period, and erasing a person (#17).

## Personal data (GDPR)

| New data | Why | Who sees it |
|---|---|---|
| Permit: person, type, dates | The type sets the days and can reveal family or health facts (Art. 9) | The type: only the director, only on Absències. Vacances reads "Permís" and its server query does not load the type |
| Sick leave: person, dates | Health data (Art. 9): the fact and the dates only | The director. No type, reason, note or document can be stored; the database refuses a type on a sick leave |
| Who covers: a person of the team, or a typed name | To know which days are uncovered | The director. The form asks for a name only |

- The date of the marriage registration is used in the browser for a warning; it is not sent or saved.
- Stored in Supabase EU with Row Level Security and no policies. Director-only access, checked in every page and Server Function. Error reports carry none of it.
- Deleting removes the rows; they also go with the person (cascade). They stay in the encrypted backups until those rotate (last 30).
- Retention: kept until the director deletes them. A period is still to be agreed with FASI.
- Issues, tests, seed and screenshots use fictional people only.

## Capabilities

### New Capabilities
- `absence-records`: permits and sick leave of a person, permit types and their days, who covers, and the Absències page.

### Modified Capabilities
- `vacation-periods`: coincidences and the calendar take permits and sick leave into account.
- `house-context`: Absències joins the navigation.

## Impact

One additive migration (enum `absence_kind`, tables `absences` and `absence_covers`, both with RLS); no existing table or row changes. The dev seed and the restore drill in CI cover the new tables. New `leave-permit` colour tokens in `DESIGN.md`. No new dependencies.
