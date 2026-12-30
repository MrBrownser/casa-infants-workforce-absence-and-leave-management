# Retrospective: Absències

- **Went well:** the prototype settled the shape of the screen, and copying Vacances (pure rules, store, gated reads, one board) left few decisions for the build.
- **Went badly:** the first run of the migration check compared two empty results and reported success, because its script had never created the database. It was rewritten and repeated. A check must fail when it has nothing to compare.
- **Found only in the browser:** dates cut inside the cover stretches at 360 px, "Tots els dies estan coberts" before anyone was chosen, and an early "Tria una persona" error when switching to "Baixa".
- **Found in review:** days stayed covered after whoever covered them left or was away, and "No cal cobrir-ho" could block the save with a hidden error. The tests looked at each absence alone; a rule that depends on another person needs a test where that person changes.
- **Still open:** the director's answers (a FASI list with more days, missing types, posts that never need cover, working days for nights and weekends), how long to keep absences, holidays after 2027.
