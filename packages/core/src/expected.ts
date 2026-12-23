// "Expected" items of the statistics: they come from the Master Calendar (nothing is typed by hand). Pure functions.
import { dateInfo, entryRange } from './dates';
import type { EntryFields } from './entry';
import { eventTypeGroup, type Count } from './stats';

export type ExpectedEntry = Pick<EntryFields, 'title' | 'type' | 'subtype' | 'exact' | 'exactEnd' | 'month' | 'monthEnd' | 'year' | 'status' | 'dateNote' | 'tentative'>;
export type ExpectedItem = { title: string; label: string; type: string; dateTbc: boolean; notConfirmed: boolean };
export type Expected = {
  year: number; total: number; period: [number, number]; /** January to December (index 0 to 11); year-only items are not in it */ months: number[]; yearOnly: number; byType: Count[]; items: ExpectedItem[];
  /** Entries left out because a page with the same title was already scanned on the website. */
  alreadyOnSite: number;
};
const norm = (s: string) => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
/** Calendar sub-type of a publication -> the types of the website (anything else is an Other Publication). */
export const pubStatsType = (subtype: string) => ['Policy Brief', 'Policy Study', 'Book'].find(t => t.toLowerCase() === String(subtype || '').trim().toLowerCase()) ?? 'Other Publication';
/** Calendar sub-type of an event -> the three event types of the statistics. */
const eventGroup = (subtype: string) => (/expert|closed/i.test(subtype) ? 'Expert meeting' : /training/i.test(subtype) ? 'Training' : eventTypeGroup(subtype));

/**
 * Expected until 31 December of `year`: every Publication (or Event) of the Master Calendar that starts in that year,
 * whether its entry is confirmed or not. A date that is still TBC stays expected even when its date is past; an entry
 * with a confirmed date stops being expected once its date has passed (it is then in the scan). today = YYYY-MM-DD.
 */
export function computeExpected(kind: 'publications' | 'events', entries: ExpectedEntry[], today: string, year: number, scannedTitles: string[] = []): Expected {
  const wanted = kind === 'publications' ? 'Publication' : 'Event';
  const onSite = new Set(scannedTitles.map(norm));
  const items: ExpectedItem[] = [], byType: Record<string, number> = {};
  const period: [number, number] = [0, 0], months: number[] = Array(12).fill(0);
  let yearOnly = 0, alreadyOnSite = 0;
  for (const e of entries) {
    if (e.type !== wanted) continue;
    const [start, end] = entryRange(e);
    if (start === '9999-12-31' || +start.slice(0, 4) !== year) continue;
    if (!(e.status === 'TBC' || end >= today)) continue;
    if (onSite.has(norm(e.title))) { alreadyOnSite++; continue; }
    const type = kind === 'events' ? eventGroup(e.subtype) : pubStatsType(e.subtype);
    byType[type] = (byType[type] || 0) + 1;
    if (e.exact || e.month) { period[+start.slice(5, 7) <= 8 ? 0 : 1]++; months[+start.slice(5, 7) - 1]++; } else yearOnly++;
    items.push({ title: e.title, label: dateInfo(e).label, type, dateTbc: e.status === 'TBC', notConfirmed: e.tentative });
  }
  items.sort((a, b) => a.label.localeCompare(b.label) || a.title.localeCompare(b.title));
  return { year, total: items.length, period, months, yearOnly, byType: Object.keys(byType).map(name => ({ name, count: byType[name] })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)), items, alreadyOnSite };
}
