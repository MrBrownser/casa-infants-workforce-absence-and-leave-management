# vacation-periods Specification

## Purpose

Vacation periods per person and year: recording, accepting, changing and deleting them, the warnings about coincidences and FASI period rules (never blocks), and the Vacances page of each House.
## Requirements
### Requirement: Vacation periods of a person
The system SHALL store vacation periods per person and year with a first day, a last day (both included) and a status, requested or accepted. A period MUST belong to the person, never to a House, and MUST NOT hold a reason. The last day MUST NOT be before the first, and both MUST be between 1 January of the year and 31 January of the next year.

#### Scenario: AA days in January
- **WHEN** the director records a 2027 period from 25/01/2028 to 31/01/2028
- **THEN** it is saved and counts toward 2027

#### Scenario: Dates that make no sense
- **WHEN** the last day is before the first one
- **THEN** nothing is saved and the form says "L'últim dia no pot ser abans del primer."

### Requirement: Record, accept, change and delete
The director SHALL be able to record a request for an active person of the House or of a shared post, change its dates, accept it, return it to requested and delete it. The dates of an accepted period MUST NOT change until it is returned to requested. Right after each of these changes the system SHALL offer "Desfés".

#### Scenario: Accept and undo
- **WHEN** the director accepts a request and presses "Desfés"
- **THEN** the period is requested again with the same dates

#### Scenario: Accepted dates are fixed
- **WHEN** a write tries to change the dates of an accepted period and keep it accepted
- **THEN** nothing changes and the message says to return it to pending first

### Requirement: Coincidences only warn
When two people shown on the same House page are away on the same day and at least one of them is on vacation, the system SHALL warn on the vacation, naming the other person, their post, the shared dates and, if it is not a vacation, "permís" or "baixa". It SHALL also warn when a person has a vacation and an absence on the same day. The warning MUST say that the posts should not coincide for two night educators, for TFM with TFT and for ET with TFT. An absence with no last day MUST count up to 30 days after today, or after its first day if that is later. A warning MUST NOT stop a save or an acceptance.

#### Scenario: Both night educators
- **WHEN** the two night educators of a House have periods that share 09/08 to 15/08
- **THEN** both show the coincidence with "aquests llocs no haurien de coincidir" and both can be accepted

#### Scenario: Vacation during a permit
- **WHEN** the ET has a permit from 10/05 to 24/05 and the TFT asks for a vacation from 17/05 to 23/05
- **THEN** the vacation shows the coincidence with the ET, "permís del 17/05 al 23/05", and "aquests llocs no haurien de coincidir"

### Requirement: Period rules only warn
The system SHALL warn, without stopping a save, when a person has a period shorter than 7 days, more than 4 periods, more than two periods with more than one that is not a multiple of 7, more days than their entitlement, or periods that overlap. AA days MUST allow one extra period.

#### Scenario: Short period
- **WHEN** the director records 4 days
- **THEN** the period is saved and the person shows a warning about the 7-day minimum

### Requirement: Vacances page
The Vacances page of a House SHALL show the active people of that House and of the shared posts with their days requested or accepted out of their entitlement and the days left, a calendar of the year with the number of people off each week, and a list per person with every warning in words. Accepted periods MUST be solid green and requested ones dashed honey. The calendar SHALL also show permits and sick leave as "Permís" and "Baixa", in their own colours, and count them in the people off each week; they MUST NOT be editable there or change anyone's vacation days. The list SHALL be the default on mobile.

#### Scenario: Shared person
- **WHEN** the shared Pedagoga has an accepted period
- **THEN** it shows on the Vacances page of both Houses

#### Scenario: Permit in the calendar
- **WHEN** a person has a permit and nobody is on vacation that week
- **THEN** the calendar shows the bar "Permís", the week counts 1 person off, and there is no coincidence

### Requirement: Director-only Vacances
The Vacances page, its data function and every vacation Server Function MUST check director access themselves, and every Server Function MUST validate its input again and reject a person of the other House.

#### Scenario: Person of the other House
- **WHEN** a request on `/carme-aymerich/vacances` changes a period of a Paulo Freire person
- **THEN** it is rejected and nothing changes

### Requirement: Dates from a calendar
Every date field of the app SHALL let the director pick the day from a calendar in Catalan with weeks starting on Monday, and SHALL keep the format `dd/mm/aaaa`. On touch screens a tap on the field MUST open the calendar and not the keyboard. With a mouse, typing the date MUST keep working and a button in the field opens the calendar. In Vacances and Saldos the calendar MUST offer only days the form accepts, and the last day of a vacation MUST open on the month of its first day.

#### Scenario: Pick a vacation on a phone
- **WHEN** the director taps "Primer dia" on a phone, chooses August and taps 9
- **THEN** the field shows 09/08/2027 and the calendar closes without the keyboard having opened

#### Scenario: Last day
- **WHEN** the first day is 09/08/2027 and the director opens the calendar of "Últim dia"
- **THEN** it shows August 2027 and the days before the 9th cannot be chosen

### Requirement: Public holidays in the date calendar
The calendar of every date field SHALL highlight the public holidays known for the month shown, SHALL name each one on hover and on keyboard focus, and SHALL list them with their day below the month so that touch screens show them too. A holiday MUST remain selectable, and its name MUST be part of the day's accessible name.

#### Scenario: May 2027
- **WHEN** the director opens the calendar on May 2027
- **THEN** days 1 and 17 are highlighted, "1 Festa del Treball" and "17 Segona Pasqua" are written below, and hovering 17 shows "Segona Pasqua"

