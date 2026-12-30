# absence-records Specification

## Purpose
Permits and sick leave of the team: what is stored about each one, who covers it, and what the director is warned about.
## Requirements
### Requirement: Absences of a person
The system SHALL store absences per person, each one a permit or a sick leave, with a first day and a last day, both included. The last day MAY be empty while nobody knows when the person returns. An absence MUST belong to the person, never to a House, and is recorded as already approved. The last day MUST NOT be before the first.

#### Scenario: Permit recorded
- **WHEN** the director records a marriage permit for Roger Beltrán Camps from 10/05/2027 to 24/05/2027
- **THEN** it is saved with no approval step and shows in "Properament" until 09/05/2027

#### Scenario: Shared person
- **WHEN** the shared Pedagoga has an absence
- **THEN** it shows on the Absències page of both Houses

#### Scenario: Dates that make no sense
- **WHEN** the last day is before the first one
- **THEN** nothing is saved and the form says "L'últim dia no pot ser abans del primer."

### Requirement: Minimal absence data
A permit SHALL hold only its person, type, dates and who covers. A sick leave MUST hold only that it is a sick leave, its dates and who covers: no type, reason, diagnosis or document, and the database itself MUST refuse a type on it. The system MUST NOT offer a notes field. The form of a sick leave SHALL remind the director not to write the reason. Deleting an absence MUST remove it and its cover from the database.

#### Scenario: Sick leave form
- **WHEN** the director chooses "Baixa"
- **THEN** the form asks only for the person, the dates and who covers, and shows the reminder

#### Scenario: Type sent with a sick leave
- **WHEN** a request records a sick leave with a permit type
- **THEN** it is rejected and nothing is saved

### Requirement: The permit type is only for the director
The type of a permit SHALL be shown only on the Absències page. Every other page and any printed sheet MUST show "Permís", and the data sent to them MUST NOT include the type.

#### Scenario: Permit on Vacances
- **WHEN** the director opens Vacances while a person has a marriage permit
- **THEN** the page and its data say "Permís" and nothing about a marriage

### Requirement: Permit types and days
The permit types, their days and their unit SHALL be defined in one list in code: marriage or registered couple, 15 natural days; serious illness, hospitalisation or operation of a relative, 5 working days; death of a partner, parent or child, 10 working days; death of another relative, 3 working days or 5 with travel; moving home, 2 working days; prenatal exams and public duties, no limit; birth, adoption or fostering, 20 weeks or 34 for a single parent. Working days MUST be Monday to Friday except the public holidays known to the app.

#### Scenario: Working days around a holiday
- **WHEN** a permit of 10 working days starts on 10/05/2027
- **THEN** its proposed last day is 24/05/2027, because 17/05/2027 is a public holiday

### Requirement: Proposed last day
When the director has chosen a permit type with a limit and the first day, the form SHALL propose the last day, and MUST keep the one she types instead. Types with more than one length SHALL offer each one as a shortcut. Types without a limit MUST NOT propose a day.

#### Scenario: Marriage
- **WHEN** the director chooses marriage and first day 10/05/2027
- **THEN** the last day shows 24/05/2027

#### Scenario: Own date
- **WHEN** she changes the last day to 20/05/2027 and then changes the first day to 11/05/2027
- **THEN** the last day is still 20/05/2027

### Requirement: Absences only warn
The form SHALL warn, without stopping a save, when: a permit is longer than its type allows; the person already has a marriage permit recorded less than a year apart; a marriage permit falls outside the year after the registration date, if she gives one, judged by its first day while it has no last day; the person works nights, weekends or as CT and the type counts working days; the person already has a vacation or absence on those days; the person covers someone else on those days, in either House; or someone else shown on the page is on vacation, permit or sick leave on those days. The last warning MUST say that the posts should not coincide for the same pairs as in Vacances. The registration date MUST NOT be sent to the server or stored.

#### Scenario: Two days too many
- **WHEN** the director enters a marriage permit from 10/05/2027 to 26/05/2027
- **THEN** the form warns that it is 17 natural days and the permit has 15, and it can be saved

#### Scenario: Past the year
- **WHEN** the registration date is 20/05/2026 and the permit ends on 24/05/2027
- **THEN** the form warns that it can be taken until 20/05/2027

#### Scenario: The person covers someone else
- **WHEN** the director records a sick leave for the Corretorn, who covers Roger Beltrán Camps on those days
- **THEN** the form warns that someone else will have to cover Roger, and it can be saved

### Requirement: Who covers, by stretches
The director SHALL be able to say who covers an absence as a list of stretches, each with an active person of the House or of a shared post, or a typed name, and its dates. Cover MUST be optional, and "No cal cobrir-ho" SHALL mark an absence that needs none; its stretches MUST be ignored, even unfinished ones. A stretch MUST be saved within the dates of the absence. The form SHALL warn when the person who covers has left the team, is away, or already covers someone else on those days, in either House.

#### Scenario: Two people cover
- **WHEN** Pol Jiménez Alcover covers from 10/05/2027 to 16/05/2027 and a typed substitute from 17/05/2027 to 24/05/2027
- **THEN** both are saved and the absence has no uncovered days

#### Scenario: Absence made shorter
- **WHEN** an absence covered until 24/05/2027 is changed to end on 20/05/2027
- **THEN** the form says the stretch will be shortened and it is saved until 20/05/2027

#### Scenario: Stretch without a person
- **WHEN** a stretch has dates and nobody chosen
- **THEN** nothing is saved and the form asks to choose who covers or remove the stretch

### Requirement: Uncovered days are flagged
The Absències page SHALL list first, in honey, every stretch of days of a current or future absence of an active person that nobody covers, with a button to choose who. A stretch that ended before today MUST NOT be listed; it still shows in the absence. A day SHALL count as uncovered when whoever covers it is on leave or on an accepted vacation, or, from today on, has left the team. A leave with no last day MUST uncover every later day. A requested vacation MUST NOT uncover a day. What was recorded MUST NOT change. An absence with "No cal cobrir-ho" MUST NOT be listed. The block MUST be hidden when nothing is uncovered.

#### Scenario: Part of the permit uncovered
- **WHEN** a permit runs from 10/05/2027 to 24/05/2027 and is covered until 16/05/2027
- **THEN** the page shows "falta cobrir del 17/05 al 24/05 (8 dies)" and its button opens the form with those dates filled in

#### Scenario: Whoever covers falls sick
- **WHEN** Pol Jiménez Alcover covers from 10/05/2027 to 24/05/2027 and gets a sick leave from 12/05/2027 to 14/05/2027
- **THEN** the page shows "falta cobrir del 12/05 al 14/05 (3 dies)"

#### Scenario: Whoever covers has no return date
- **WHEN** today is 12/04/2027, Pol Jiménez Alcover has an open sick leave and covers a permit from 10/05/2027 to 24/05/2027
- **THEN** the page lists the whole stretch, from 10/05 to 24/05, as uncovered

#### Scenario: Whoever covers leaves the team
- **WHEN** Pol Jiménez Alcover is marked inactive on Equip before a permit they cover
- **THEN** the days they covered are listed as uncovered

#### Scenario: Open sick leave without cover
- **WHEN** a sick leave started on 08/04/2027, has no last day and nobody covers it
- **THEN** the page shows "falta cobrir des del 08/04"

### Requirement: Absències page
The Absències page of a House SHALL list the absences of its people and of the shared posts in three groups: "Ara són fora", "Properament" and "Acabades", using today's date in Europe/Madrid. Each one SHALL show the person, their post, "Permís" or "Baixa", the permit type, the dates, the length and who covers. Absences of inactive people MUST appear under "Acabades" marked "Antic membre".

#### Scenario: Back at work
- **WHEN** the last day of a sick leave was yesterday
- **THEN** it appears under "Acabades"

### Requirement: Record, change, delete and undo
The director SHALL be able to record an absence for an active person, change its kind, type, dates and cover, close an open one with its last day, and delete it. Right after each of these the system SHALL offer "Desfés", which restores the absence and its cover as they were.

#### Scenario: Delete and undo
- **WHEN** the director deletes a permit with two stretches of cover and presses "Desfés"
- **THEN** the permit is back with the same type, dates and stretches

### Requirement: Director-only absences
The Absències page, its data function and every absence Server Function MUST check director access themselves. Every Server Function MUST validate its input again and reject an absence of a person of the other House.

#### Scenario: Person of the other House
- **WHEN** a request on `/carme-aymerich/absencies` changes an absence of a Paulo Freire person
- **THEN** it is rejected and nothing changes

