## ADDED Requirements

### Requirement: Saldos balances of a House
The Saldos page of a House (`/<house>/saldos`) SHALL show, for one year, every active person of that House and of the shared posts with: their vacation days of the year including AA days, their AP no recuperable hours left and requests used of 5, their AP recuperable hours used and requests of 3, and their current calendar surplus. It MUST NOT show people of the other House. Next to the entitlement it SHALL show the accepted vacation days of the year and the days left; requested periods MUST NOT count.

#### Scenario: Vacation days with AA
- **WHEN** a person has 31 vacation days and 3 AA days in 2027
- **THEN** Saldos 2027 shows "34 dies (3 AA)" for that person

#### Scenario: Paulo Freire in 2027
- **WHEN** the director opens `/paulo-freire/saldos`
- **THEN** the page is titled "Saldos 2027" and lists the active Paulo Freire people plus Meritxell Torres Vila and Sílvia Miró Esteve, each with their vacation days, AP balances and surplus, and no Carme Aymerich people

#### Scenario: Accepted vacations
- **WHEN** a person entitled to 31 days has 14 accepted and 7 requested
- **THEN** Saldos shows "14 acceptats · en queden 17"

### Requirement: Years shown
The pages with yearly data SHALL offer only the years listed in code, 2027 for now. They SHALL open the current year in Europe/Madrid when it is listed and otherwise the latest listed year. The year switcher MUST be hidden while only one year is listed and otherwise MUST keep the choice in the URL. Data of other years MUST stay in the database.

#### Scenario: Only 2027
- **WHEN** the director opens Saldos in December 2026, or with `?year=2026`
- **THEN** the page shows 2027 and no year switcher

## REMOVED Requirements

### Requirement: Saldos lists the balances of a House
**Reason**: Saldos now also shows accepted vacation days.
**Migration**: Replaced by "Saldos balances of a House".

### Requirement: Saldos year
**Reason**: The director only wants 2027 for now.
**Migration**: Replaced by "Years shown". Data of other years stays in the database.
