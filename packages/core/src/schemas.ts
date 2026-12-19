import { z } from 'zod';
import { TYPES } from './config';

const txt = z.string().trim().default('');

/** One calendar entry as submitted by a colleague. Validation lives here so any app (web, API, import script) shares it. */
export const entryInput = z.object({
  title: z.string().trim().min(1, 'A title is required.'),
  type: z.enum(TYPES, { message: 'Please choose a type.' }),
  subtype: txt, exact: txt, exactEnd: txt, month: txt, monthEnd: txt, year: txt,
  status: z.enum(['Confirmed', 'TBC']).default('Confirmed'),
  tentative: z.boolean().default(false),
  organiser: txt, location: txt, mainTheme: txt, description: txt, hook: txt, teams: txt,
}).refine(v => v.exact || v.month || v.year, { message: 'Give an exact date, a month or at least a year.' })
  .refine(v => !v.exactEnd || (v.exact && v.exactEnd >= v.exact), { message: 'The end date must come after the start date.' });

export type EntryInput = z.infer<typeof entryInput>;
