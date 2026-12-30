# Director feedback on the prototypes

Feedback collected by the product owner while showing the static prototypes
(`public/prototypes/`) to the director. Answers are kept in the director's words (Catalan),
with the decision they imply for the real app.

## Round 1: Saldos (vacation and AP balances)

| Question | Answer | Implication |
|---|---|---|
| Overall | "M'agrada, ho faria servir." | The balances view is the right shape. |
| Are these the numbers you check every day? | "Sí, és la informació que necessito portar al dia." | Keep exactly: vacation days to plan (with AA), AP no recuperables (24 h, 5 days), AP recuperables, calendar surplus. |
| Hours as 3:45 or 3,75? | "Deixa-ho així, ja anirem provant-ho." | Accept both formats for now. |
| Deduct AP recuperables from the surplus automatically? | "Sí, si no se'n té, que el negatiu pugui pujar." | Never block an AP recuperable for lack of surplus; let the balance go (further) negative. |
| How do people return owed hours today? | "Quan hi ha necessitat de treball se li demana que retorni hores." | Returning hours is ad hoc, on the director's request. Open question: record returned hours in the app so the surplus goes back up. |
| Both Houses at once or one at a time? | "Una per una." | Keep one House at a time (already the URL model). |

Other: the CT role is called **"corretorn"**, not "corretor". Fixed in the prototypes; the app
says "Corretorn" (`src/lib/posts.ts`).

## Round 2: Vacances

Answers of 2026-10-26 (issue #7). They take precedence over FPOL32.

| Question | Her answer | Decision |
|---|---|---|
| First impression | Approved should be green, not red, and should not move in the calendar. | Green tokens; an accepted period goes back to pending before its dates change. |
| How many people off at once? | It depends on the post and shift: mark two people off at once as a conflict and she handles it. | Any coincidence warns, never blocks. |
| Which posts can never coincide? | The two EN of a House, the TFs, and ET with TFT. | A stronger warning for these. |
| How do requests arrive? | By email; she prepares the calendar and the team agrees in a meeting. | She enters the requests. |
| Who gives way? | Dialogue, then rotation, then the document's priorities (never needed so far). | The app does not decide. |
| Changes after closing? | Generally none; two months ahead, through Departament de Persones. | For the locking step, not built yet. |
| AA days, until when? | 31 January of the next year. | The 2027 window ends on 31/01/2028. |
| Fewer than 7 days left? | Full weeks first; the last period takes 10 days or whatever completes the total. | Warnings on period length; never a block. |

December 2026, testing the app: years other than 2027 do not interest her for now. The app opens in
2027 and offers another year only when it holds data. The product owner tested on an Android phone
and asked for a calendar to pick dates (`date-picker`).

To ask her: may two periods split freely (12 + 19)? Today it saves without a warning.

## Absències (permits and sick leave)

December 2026. She needs to record permits now. The product owner chose option A (the
list) of `absencies.html` and built it without waiting for her answer.

To ask her: does FASI give more days than the list in `docs/domain.md` §6, are types missing, and do
some posts never need cover?

## Still to show

- El mes (printable monthly rota and absences).
