// Pages holding several documents (sub-entries), rows to fix, and comparison with the Google Sheet. Pure functions.
import { absolute, anchors, clean } from './scan';
import { foldTheme } from './stats';

/** Address of a page without "#…", final slash or capital letters. */
export const pageKey = (link: string) => String(link || '').trim().replace(/[?#].*$/, '').replace(/\/+$/, '').replace(/^http:/i, 'https:').toLowerCase();
/** A sub-entry is an entry typed by hand (or picked from the page) that carries the address of a page. */
export const isSubItem = (r: { link?: string; status?: string }) => r.status === 'manual' && /^https?:[^#]*#manual-/i.test(r.link ?? '');
/** Number of sub-entries of each page. */
export function subCounts(rows: { link?: string; status?: string }[]) {
  const out: Record<string, number> = {};
  for (const r of rows) if (isSubItem(r)) { const k = pageKey(r.link!); out[k] = (out[k] || 0) + 1; }
  return out;
}
/** A page that has sub-entries is not counted: only what is inside it counts. */
export function withoutContainers<T extends { link?: string; status?: string }>(rows: T[]): T[] {
  const subs = subCounts(rows);
  return rows.filter(r => isSubItem(r) || !r.link || !subs[pageKey(r.link)]);
}

export type PageDoc = { url: string; title: string; authors: string; year: string };
/** Every PDF linked on a page: title = text of the link, authors = what follows "By". */
export function parseDocuments(html: string): PageDoc[] {
  const list = anchors(html).filter(a => /\.pdf(\?|#|$)/i.test(a.href));
  const out: PageDoc[] = [];
  list.forEach((a, i) => {
    const url = absolute(a.href), title = clean(a.inner);
    if (!title || /^(download|pdf|read|open)\b.{0,15}$/i.test(title) || out.some(d => d.url === url)) return;
    const after = clean(html.slice(a.end, Math.min(list[i + 1]?.index ?? html.length, a.end + 600)).replace(/<\/(p|div|li|h\d)>|<br\s*\/?>/gi, ' | '));
    const by = /\bBy\s+(.+?)\s*(?:[–—|]|\s-\s|Editors?\b|$)/.exec(after);
    out.push({ url, title, authors: by ? by[1].trim().slice(0, 200) : '', year: /^\s*\((20\d\d)\)/.exec(after)?.[1] ?? '' });
  });
  return out;
}

type CheckRow = { kind: string; status: string; link: string; date: string; mainTheme: string; type: string; location: string };
const COUNTED = ['ok', 'edited', 'manual'];
/** Why a row needs a look: not read, or counted with something missing. [] = nothing to fix. */
export function problems(r: CheckRow): string[] {
  if (r.status === 'error') return ['not read (not counted)'];
  if (r.status === 'pending') return ['waiting to be read (not counted)'];
  if (!COUNTED.includes(r.status)) return [];
  const out: string[] = [];
  if (!r.date) out.push('no date');
  if (!foldTheme(r.mainTheme)) out.push('no main theme');
  if (r.kind === 'publication' && !r.type) out.push('no type');
  if (r.kind === 'event' && !r.location) out.push('no location');
  return out;
}

export type Difference = { link: string; title: string; sheet: number; site: number; why: string };
/** Compares the addresses pasted from the Google Sheet (one row per line) with what the site counts. */
export function compareWithSheet(text: string, rows: { link: string; status: string; title: string; date: string }[], kind: 'publication' | 'event') {
  const sheet: Record<string, number> = {};
  for (const line of text.split('\n')) {
    const m = new RegExp(`https?://(?:www\\.)?feps-europe\\.eu/${kind}/[^\\s"',;)]+`, 'i').exec(line);
    if (m) { const k = pageKey(m[0].replace('//www.', '//')); sheet[k] = (sheet[k] || 0) + 1; }
  }
  const counted = withoutContainers(rows).filter(r => COUNTED.includes(r.status) && r.link.startsWith('http') && !(r.date && r.date < '2022'));
  const site: Record<string, number> = {};
  for (const r of counted) { const k = pageKey(r.link); site[k] = (site[k] || 0) + 1; }
  const out: Difference[] = [];
  for (const k of new Set([...Object.keys(sheet), ...Object.keys(site)])) {
    const a = sheet[k] || 0, b = site[k] || 0;
    if (a === b) continue;
    const row = rows.find(r => pageKey(r.link) === k);
    const why = !a ? 'on the site, not in the Sheet' : b ? 'not the same number of rows'
      : !row ? 'never found by the scan' : row.date && row.date < '2022' ? 'dated before 2022 on the site' : `on the site but not counted (${row.status})`;
    out.push({ link: k, title: row?.title ?? '', sheet: a, site: b, why });
  }
  return { sheetRows: Object.values(sheet).reduce((s, n) => s + n, 0), siteRows: counted.length, differences: out.sort((x, y) => x.why.localeCompare(y.why) || x.link.localeCompare(y.link)) };
}
