## Context

See `brainstorm.md` for the decisions and legal sources. The staging database holds real people, APs and vacations. Vacances is the pattern to follow: pure rules in `src/lib`, a store without auth, director-gated reads and Server Functions, one board component with "Desfés".

## Goals / Non-Goals

**Goals:** record a permit in under a minute on a phone; make uncovered days impossible to miss; keep sensitive data out of every place that does not need it.

**Non-Goals:** see `proposal.md`.

## Decisions

### D1. Two tables
- `absences`: `person_id` (cascade), `kind` (`permit` | `sick`), `permit_type` (text, null), `starts_on`, `ends_on` (null = still open), `cover_not_needed`, `created_at`. No House and no year: absences follow the person and can cross a year.
- `absence_covers`: `absence_id` (cascade), `person_id` (cascade, null), `name` (null), `starts_on`, `ends_on` (null = until the person is back).
- CHECKs: last day not before the first; a permit has a type and a sick leave has none; a stretch has either a person or a non-empty name of at most 80 characters; years 2000 to 2100. RLS on both.
- **Why text for the type:** the list will grow on demand. The app checks the key against the code list, as it does for `post_key`, so a new type needs no migration. *Rejected:* a database enum.
- **Why a table for cover:** El mes will need it by day. *Rejected:* free text (Q4) and a JSON column (no foreign key).

### D2. Types in one list
`src/lib/permits.ts` holds key, label, days, unit (`natural`, `working`, `week` or none), quick choices and hint. Working days are Monday to Friday without the holidays of `src/lib/holidays.ts`. For people who work nights or weekends, and for the CT, the form asks to review the last day, because the schedules in `posts.ts` are still provisional. A stored key missing from the list shows as "Permís", so removing a type never breaks the page.

### D3. Rules in one module
`src/lib/absences.ts` computes the proposed last day, the gaps in cover, the live form check, the groups and the view. The server validates dates, type and people only; no rule needs a lock.

### D4. Cover follows the absence
On save the server clips each stretch to the dates of the absence and drops those left outside; the form says so first. Stretches may overlap (two people can share a day). Absence and stretches are written in one transaction, replacing the previous stretches.

A stretch counts only while whoever covers is there: `standingCovers` takes out their absences, their accepted vacations and, from today on, everything if they have left the team. The stored stretch does not change, so the days are covered again if their absence is deleted. *Why:* a day shown as covered when nobody will come is the worst mistake this page can make.

A stretch may name any existing person, while the absent person must belong to the House of the route. The form offers only active people of the House and shared posts. *Why:* someone who covered and later moved House or left must not make the absence impossible to edit or undo.

### D5. Absences without a last day
They count as uncovered or covered "until back". For coincidences they count up to 30 days after today, or after their first day if later. *Why:* otherwise one open sick leave would warn on every vacation of the year. This limit is only for coincidences: for who covers, an open absence has no end, because nobody can count on that person until they give a date.

### D6. The type stays on Absències
Two queries: the one for Absències loads the type; the one for Vacances selects person, kind and dates only. A test checks that the data sent to Vacances has no type. All pages are director-only today; this keeps the rule true when more roles arrive (SPEC-002).

### D7. Vacances
Coincidence texts gain the reason ("permís", "baixa"); a person's own absence that overlaps their vacation is also a notice. The calendar draws absences as bars that do not open a form, and the weekly count includes them. A week is a coincidence only if at least one of the people off is on vacation, and honey only while a vacation request waits.

### D8. Colours
Honey marks uncovered days: they wait for the director's decision. Permits get new tokens `leave-permit`, with the mauve now reserved for "Formació", which no screen uses; `DESIGN.md` gives the mauve to Permís and leaves Formació without a colour until it is built. Sick leave keeps its blue.

### D9. Former members
An inactive person's absences stay under "Acabades" marked "Antic membre", so they can still be deleted. They never count as uncovered or as a coincidence.

## Risks / Trade-offs

- [Working days for hospitalisation come from a ruling read in secondary sources, and for moving home from our reading] → the app only proposes a date and never blocks; the number is one line in code.
- [No holiday list after 2027] → proposed dates in 2028 ignore holidays until the list is added.
- [Five tabs on a narrow phone] → check at 360 px that no label is cut.
- [A typed name could carry more than a name] → short field, name-only label, no notes field anywhere.
- [Previews share the dev database and do not migrate] → Absències and Vacances fail on a preview until the change is merged into `dev`.

## Migration Plan

Additive migration, applied by the deploy build. The previous version of the app keeps working with it, so rollback is redeploying that version; the new tables can stay. Staging gets it only with a promotion the product owner asks for.

## Open Questions

For the director, none of them blocking: whether some posts never need cover, whether types are missing, whether FASI gives more days, and how working days count for nights and weekends. For FASI: how long to keep absences.
