## MODIFIED Requirements

### Requirement: Coincidences only warn
When two people shown on the same House page are away on the same day and at least one of them is on vacation, the system SHALL warn on the vacation, naming the other person, their post, the shared dates and, if it is not a vacation, "permís" or "baixa". It SHALL also warn when a person has a vacation and an absence on the same day. The warning MUST say that the posts should not coincide for two night educators, for TFM with TFT and for ET with TFT. An absence with no last day MUST count up to 30 days after today, or after its first day if that is later. A warning MUST NOT stop a save or an acceptance.

#### Scenario: Both night educators
- **WHEN** the two night educators of a House have periods that share 09/08 to 15/08
- **THEN** both show the coincidence with "aquests llocs no haurien de coincidir" and both can be accepted

#### Scenario: Vacation during a permit
- **WHEN** the ET has a permit from 10/05 to 24/05 and the TFT asks for a vacation from 17/05 to 23/05
- **THEN** the vacation shows the coincidence with the ET, "permís del 17/05 al 23/05", and "aquests llocs no haurien de coincidir"

### Requirement: Vacances page
The Vacances page of a House SHALL show the active people of that House and of the shared posts with their days requested or accepted out of their entitlement and the days left, a calendar of the year with the number of people off each week, and a list per person with every warning in words. Accepted periods MUST be solid green and requested ones dashed honey. The calendar SHALL also show permits and sick leave as "Permís" and "Baixa", in their own colours, and count them in the people off each week; they MUST NOT be editable there or change anyone's vacation days. The list SHALL be the default on mobile.

#### Scenario: Shared person
- **WHEN** the shared Pedagoga has an accepted period
- **THEN** it shows on the Vacances page of both Houses

#### Scenario: Permit in the calendar
- **WHEN** a person has a permit and nobody is on vacation that week
- **THEN** the calendar shows the bar "Permís", the week counts 1 person off, and there is no coincidence
