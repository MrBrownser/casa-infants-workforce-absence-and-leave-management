## ADDED Requirements

### Requirement: Public holidays in the date calendar
The calendar of every date field SHALL highlight the public holidays known for the month shown, SHALL name each one on hover and on keyboard focus, and SHALL list them with their day below the month so that touch screens show them too. A holiday MUST remain selectable, and its name MUST be part of the day's accessible name.

#### Scenario: May 2027
- **WHEN** the director opens the calendar on May 2027
- **THEN** days 1 and 17 are highlighted, "1 Festa del Treball" and "17 Segona Pasqua" are written below, and hovering 17 shows "Segona Pasqua"
