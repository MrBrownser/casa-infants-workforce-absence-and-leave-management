# Decision log: Vacances, first version

- **Context.** The director is testing with her real team and asked how to enter vacations. She negotiates the 2027 plan in January; the calendar closes on 15 February. Her answers on the prototype are in #7.
- **Q1. Whole prototype or a smaller version?** Smaller (product owner, 2026-12-26): enter, accept, warn, show days left. Dragging, suggested dates, bulk accept and locking the plan come later.
- **Q2. Do rules block?** No. Everything is a warning (product owner). Only dates that make no sense stop a save: the end before the start, or outside the year's window.
- **Q3. What is a coincidence?** Two people of the House off on the same day (#7). Night with night, TFM with TFT and ET with TFT get a stronger text. Her answer takes precedence over FPOL32 §3.
- **Q4. How are days split?** Two periods split freely from 7 days up (FPOL32 §4 and the text in #7); more than two go in blocks of 7 plus one remainder. Still to confirm; it only warns.
- **Q5. Colours and moving.** Accepted is green, never red, and does not move: it goes back to requested first.
- **Q6. Which years?** 2027 (director). Another year appears in the switcher only when it holds data (product owner), and never opens by default. Nothing is deleted.
- **Q7. Existing data.** Both teams and some APs are already in staging: the migration only adds.
