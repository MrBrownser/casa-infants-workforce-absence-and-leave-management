# Decision log: Absències, first version

- **Context.** The director uses the app with her real team and needs to record permits now. This goes ahead of locking the vacation plan (#11) and replaces "not to be built yet" in #3. Two options of the screen were built in `public/prototypes/absencies.html`.
- **Q1. Which screen?** Option A, the list (product owner, 2026-12-28): it answers first what needs a decision and works on a phone. Option B, the calendar, is not built. The director has not answered the prototype's questions; none of them blocks this version.
- **Q2. Name and place.** One section, "Absències", for permits and sick leave, instead of the "Permisos" tab first asked for (product owner).
- **Q3. Is there a request to accept?** No. The director records permits that are already approved (product owner).
- **Q4. Who covers: free text or data?** The first brief said optional free text and left coverage by days out. The product owner then rejected free text ("no tiene mucho sentido si luego no se puede usar ese dato para nada") and asked the app to flag what is uncovered and let the director assign people. Chosen: optional stretches, each with a person and dates. Assigning shifts or hours stays out.
- **Q5. Is the type stored?** Yes, and only the director reads it, on Absències (product owner). Everywhere else the word is "Permís". A sick leave has no type or reason.
- **Q6. Which types and days?** The ones found in the sources, in one list in code; more are added when the director asks (product owner). FASI has given no internal list.
- **Q7. Natural or working days?** Checked on 2026-12-28:

| Type | Days | Source |
|---|---|---|
| Marriage or registered couple | 15 natural, uninterrupted unless agreed, within one year of the registration | Statute art. 37.3.a; agreement art. 38.c and its joint committee (CPAS/33) |
| Serious illness, hospitalisation or operation of a relative | 5 working | Statute art. 37.3.b says "cinco días"; working according to the Supreme Court (STS 1084/2025), read only in secondary sources |
| Death of a partner, parent or child | 10 working, starting within 4 weeks | Statute art. 37.3.b bis |
| Death of another relative up to second degree, in-laws included | 3 working, 5 with travel | Statute art. 37.3.b bis |
| Moving home | 2 | Agreement art. 38.d does not say which; counted as working (our reading) |
| Prenatal exams, public duties | the time needed | Statute art. 37.3.d and f |
| Birth, adoption, fostering | 20 weeks, 34 for a single parent; the first 6 in a row, the rest can be split | Statute art. 48.4 |

  Sources: BOE-A-2015-11430 (text of 25/11/2026); DOGC 7512 (agreement 79002575012007). The agreement's own days for illness and death are lower, so the Statute applies.
- **Q8. Do rules block?** No, everything is a warning, as in Vacances. Only impossible data stops a save.
- **Q9. Does Vacances count sick leave too?** The brief names permits. Both are counted, since either leaves the House with one person fewer (our proposal).
