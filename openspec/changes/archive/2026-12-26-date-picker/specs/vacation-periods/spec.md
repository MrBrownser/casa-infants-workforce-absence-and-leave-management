## ADDED Requirements

### Requirement: Dates from a calendar
Every date field of the app SHALL let the director pick the day from a calendar in Catalan with weeks starting on Monday, and SHALL keep the format `dd/mm/aaaa`. On touch screens a tap on the field MUST open the calendar and not the keyboard. With a mouse, typing the date MUST keep working and a button in the field opens the calendar. In Vacances and Saldos the calendar MUST offer only days the form accepts, and the last day of a vacation MUST open on the month of its first day.

#### Scenario: Pick a vacation on a phone
- **WHEN** the director taps "Primer dia" on a phone, chooses August and taps 9
- **THEN** the field shows 09/08/2027 and the calendar closes without the keyboard having opened

#### Scenario: Last day
- **WHEN** the first day is 09/08/2027 and the director opens the calendar of "Últim dia"
- **THEN** it shows August 2027 and the days before the 9th cannot be chosen
