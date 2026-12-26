## Why

Testing Vacances on an Android phone, the product owner found that a date can only be typed on the numeric keyboard, with no calendar to pick it from, and that the arrow of the select fields sticks to the edge.

## What Changes

- Every date field (Vacances, Saldos, Equip) gets a calendar: a button in the field, and the whole field on touch screens. Typing still works.
- Select fields draw their own arrow, with room on the right.

## Non-goals

- A native date input: it follows the browser language, not dd/mm/aaaa.
- Picking a whole range in one calendar, or showing coincidences and holidays in it.
