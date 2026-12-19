import { MONTH_ABBR, MONTH_NAMES } from './config';
import type { EntryFields } from './entry';

type D = Pick<EntryFields, 'exact' | 'exactEnd' | 'month' | 'monthEnd' | 'year' | 'status' | 'dateNote'>;
const DAY = /^\d{4}-\d{2}-\d{2}$/, MON = /^\d{4}-\d{2}$/, YR = /^\d{4}$/;
const fmtDay = (s: string) => `${s.slice(8, 10)} ${MONTH_ABBR[+s.slice(5, 7) - 1]} ${s.slice(0, 4)}`;
const fmtMonth = (s: string) => `${MONTH_NAMES[+s.slice(5, 7) - 1]} ${s.slice(0, 4)}`;

export function dateInfo(e: D): { label: string; precision: 'Day' | 'Month' | 'Year' | 'None' } {
  let label = 'No date', precision: 'Day' | 'Month' | 'Year' | 'None' = 'None';
  if (DAY.test(e.exact)) {
    precision = 'Day'; label = fmtDay(e.exact);
    if (DAY.test(e.exactEnd) && e.exactEnd > e.exact) label += ' → ' + fmtDay(e.exactEnd);
  } else if (MON.test(e.month)) {
    precision = 'Month'; label = fmtMonth(e.month);
    if (MON.test(e.monthEnd) && e.monthEnd > e.month) label += ' → ' + fmtMonth(e.monthEnd);
  } else if (YR.test(e.year)) { precision = 'Year'; label = e.year; }
  if (e.status === 'TBC' && precision !== 'None') label += ' (TBC)';
  if (e.dateNote && precision !== 'None') label += ' – ' + e.dateNote;
  return { label, precision };
}

/** First and last day covered by an entry (a month or a year covers all its days). */
export function entryRange(e: D): [string, string] {
  if (DAY.test(e.exact)) return [e.exact, DAY.test(e.exactEnd) && e.exactEnd > e.exact ? e.exactEnd : e.exact];
  if (MON.test(e.month)) return [e.month + '-01', (MON.test(e.monthEnd) && e.monthEnd > e.month ? e.monthEnd : e.month) + '-31'];
  if (YR.test(e.year)) return [e.year + '-01-01', e.year + '-12-31'];
  return ['9999-12-31', '9999-12-31'];
}

/** Sort key: a year-only entry goes at the end of its year. */
export function sortKey(e: D): string {
  if (DAY.test(e.exact)) return e.exact;
  if (MON.test(e.month)) return e.month + '-01';
  if (YR.test(e.year)) return e.year + '-13';
  return 'ZZZZ';
}

export function nextDay(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
}
