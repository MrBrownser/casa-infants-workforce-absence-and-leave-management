// src/lib/vacation-schemas.ts
// Schemas of the vacation forms, re-parsed by the Server Functions. Dates travel
// as the form's dd/mm/aaaa text. Messages are Catalan UI copy.
import { z } from 'zod';
import { DATE_MESSAGE } from './ap-schemas';
import { parseDateDdMmYyyy } from './dates';
import { VACATION_STATUSES, rangeError } from './vacations';

const date = z
  .string()
  .trim()
  .transform((value, ctx) => {
    const parsed = parseDateDdMmYyyy(value);
    if (!parsed) {
      ctx.addIssue({ code: 'custom', message: DATE_MESSAGE });
      return z.NEVER;
    }
    return parsed;
  });

const status = z.enum(VACATION_STATUSES);

/** A new request, or a deleted period sent back by "Desfés" with its status. */
export const addVacationSchema = z
  .object({ personId: z.uuid('Tria una persona.'), year: z.number().int().min(2000).max(2100), startsOn: date, endsOn: date, status })
  .superRefine((value, ctx) => {
    const message = rangeError(value.year, value);
    if (message) ctx.addIssue({ code: 'custom', path: ['endsOn'], message });
  });

export type VacationInput = z.input<typeof addVacationSchema>;

const periodId = z.uuid('Aquestes vacances ja no existeixen.');

/** The year is the stored one, so the Server Function checks the date window. */
export const updateVacationSchema = z.object({ periodId, startsOn: date, endsOn: date, status });

export const vacationIdSchema = z.object({ periodId });
