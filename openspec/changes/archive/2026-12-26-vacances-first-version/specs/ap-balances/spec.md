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
The pages with yearly data SHALL offer the years listed in code, 2027 for now, plus any other year with saved opening balances, APs or vacations of a person of that House or of a shared post. They SHALL open the current year in Europe/Madrid when it is listed in code and otherwise the latest listed year; a year offered only because it holds data MUST NOT open by default. The year switcher MUST be hidden while only one year is offered and otherwise MUST keep the choice in the URL. Data of other years MUST stay in the database.

#### Scenario: Only 2027
- **WHEN** the director opens Saldos in December 2026, or with `?year=2026`, and nothing is saved for another year
- **THEN** the page shows 2027 and no year switcher

#### Scenario: Data saved in 2026
- **WHEN** a person of the House has an AP counted toward 2026 and the director opens Saldos
- **THEN** the page shows 2027 with a year switcher offering 2026 and 2027

## REMOVED Requirements

### Requirement: Saldos lists the balances of a House
**Reason**: Saldos now also shows accepted vacation days.
**Migration**: Replaced by "Saldos balances of a House".

### Requirement: Saldos year
**Reason**: The director only wants 2027 for now.
**Migration**: Replaced by "Years shown". Data of other years stays in the database.
