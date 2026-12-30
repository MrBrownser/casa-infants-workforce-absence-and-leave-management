// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

// Prisma does not show these in schema.prisma: the database refuses impossible
// rows, and a type on a sick leave, even if the app has a bug.
it('keeps the hand-written CHECKs of the absences migration', () => {
  const sql = readFileSync(join(process.cwd(), 'prisma/migrations/20261229120000_absences/migration.sql'), 'utf8');
  expect(sql).toContain(`"absences_permit_type_check" CHECK (("kind" = 'permit') = ("permit_type" IS NOT NULL))`);
  for (const name of ['absences_dates_check', 'absence_covers_who_check', 'absence_covers_dates_check']) expect(sql).toContain(`"${name}"`);
});
