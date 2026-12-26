'use server';
import { revalidatePath } from 'next/cache';
import { EVENT_TYPE_NAMES, STATS_FIRST_YEAR, STATS_MAIN_THEMES, itemKindOfUrl, locationGroup, scanStatus, type ItemKind, type PageDoc } from '@feps/core';
import { getStatsItem, updateStatsItem, addManualItem, addPendingLinks, addTranslation, countPending, deleteManualItem, deleteTranslation, setManualType, listCountedItems, listOptions, markScanError, nextPending, queueLink, requeueErrors, requeueFinishedEvents, requeueKind, saveScan } from '@feps/db';
import { me } from '@feps/auth';
import { db } from '@/lib/db';
import { discover, pageDocuments, scanPage, todayBrussels } from '@/lib/scan';

export type StatsResult = { ok: boolean; message: string; log?: string[]; remaining?: number; processed?: number };
const BATCH = 12, PARALLEL = 4; // a Worker run can only make a limited number of requests
const fail = (e: unknown): StatsResult => ({ ok: false, message: e instanceof Error ? e.message : String(e) });
async function admin() { const u = await me(); if (!u.admin) throw new Error('Admins only.'); return u; }
const isKind = (k: string): k is ItemKind => k === 'publication' || k === 'event';

/** Step 1: finds every page of the site and queues the new ones. Nothing is downloaded yet. */
export async function discoverAction(kind: string): Promise<StatsResult> {
  try {
    await admin();
    if (!isKind(kind)) return { ok: false, message: 'Unknown kind.' };
    const r = await discover(kind);
    if (!r.urls.length) return { ok: false, message: 'No page found (see the details).', log: r.log };
    const added = await addPendingLinks(db, kind, r.urls);
    if (kind === 'event') await requeueFinishedEvents(db, todayBrussels());
    revalidatePath('/stats', 'layout');
    return { ok: true, message: `${r.urls.length} page(s) found by ${r.method}, ${added} new.`, log: r.log };
  } catch (e) { return fail(e); }
}

/** Step 2: reads the next pages of the queue (run it again until nothing is waiting). */
export async function scanBatchAction(kind: string): Promise<StatsResult> {
  try {
    await admin();
    if (!isKind(kind)) return { ok: false, message: 'Unknown kind.' };
    const items = await nextPending(db, kind, BATCH), today = todayBrussels();
    if (!items.length) return { ok: true, message: 'Nothing waiting to be scanned.', remaining: 0, processed: 0 };
    let ok = 0, upcoming = 0, old = 0, errors = 0;
    for (let i = 0; i < items.length; i += PARALLEL) {
      await Promise.all(items.slice(i, i + PARALLEL).map(async it => {
        try {
          const r = await scanPage(kind, it.link);
          const status = scanStatus(kind, r, today);
          await saveScan(db, it.id, r, status);
          if (status === 'upcoming') upcoming++; else if (status === 'old') old++; else ok++;
        } catch (e) { errors++; await markScanError(db, it.id, e instanceof Error ? e.message : String(e)); }
      }));
    }
    revalidatePath('/stats', 'layout');
    const remaining = await countPending(db, kind);
    return { ok: true, remaining, processed: items.length, message: `${items.length} page(s) read: ${ok} added to the statistics${upcoming ? `, ${upcoming} upcoming event(s) left out` : ''}${old ? `, ${old} before ${STATS_FIRST_YEAR} left out` : ''}${errors ? `, ${errors} error(s)` : ''}.` };
  } catch (e) { return fail(e); }
}

/** Reads one queued page right now. */
async function scanLink(kind: ItemKind, id: number, link: string): Promise<StatsResult> {
  try {
    const r = await scanPage(kind, link), status = scanStatus(kind, r, todayBrussels());
    await saveScan(db, id, r, status);
    revalidatePath('/stats', 'layout');
    return { ok: true, message: `“${r.title}” read${status === 'upcoming' ? ' (upcoming event: not counted until it is over)' : status === 'old' ? ` (dated before ${STATS_FIRST_YEAR}: left out of the statistics)` : ''}.` };
  } catch (e) { const m = e instanceof Error ? e.message : String(e); await markScanError(db, id, m); revalidatePath('/stats', 'layout'); return { ok: false, message: m }; }
}

/** One address (publication or event), read immediately. */
export async function scanUrlAction(url: string): Promise<StatsResult> {
  try {
    await admin();
    const u = url.trim().replace(/[?#].*$/, ''), kind = itemKindOfUrl(u);
    if (!kind) return { ok: false, message: 'The address must start with https://feps-europe.eu/publication/ or https://feps-europe.eu/event/.' };
    const link = u.endsWith('/') ? u : u + '/';
    return await scanLink(kind, await queueLink(db, kind, link), link);
  } catch (e) { return fail(e); }
}

/** Reads a row again from its page: what was corrected by hand is replaced by what the page says. */
export async function rescanItemAction(id: number): Promise<StatsResult> {
  try {
    await admin();
    const it = await getStatsItem(db, id);
    if (!it || !isKind(it.kind)) return { ok: false, message: 'This row no longer exists.' };
    if (it.status === 'manual' || !it.link.startsWith('http')) return { ok: false, message: 'An entry typed by hand has no page to read.' };
    return await scanLink(it.kind, await queueLink(db, it.kind, it.link), it.link);
  } catch (e) { return fail(e); }
}

/** Correction of a row typed by the admin. A corrected row is kept as it is: a scan never overwrites it. */
export async function updateItemAction(_prev: StatsResult | null, f: FormData): Promise<StatsResult> {
  try {
    await admin();
    const it = await getStatsItem(db, Number(f.get('id')));
    if (!it || !isKind(it.kind)) return { ok: false, message: 'This row no longer exists.' };
    const s = (k: string) => String(f.get(k) ?? '').trim(), ev = it.kind === 'event';
    const title = s('title'), date = s('date'), endDate = ev ? s('endDate') : '', main = s('mainTheme');
    if (!title) return { ok: false, message: 'Please give the title.' };
    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return { ok: false, message: 'The date is not valid.' };
    if (endDate && (!/^\d{4}-\d{2}-\d{2}$/.test(endDate) || endDate < date)) return { ok: false, message: 'The end date is not valid.' };
    if (main && main !== it.mainTheme && !STATS_MAIN_THEMES.includes(main)) return { ok: false, message: 'Unknown main theme.' };
    const list = (k: string) => [...new Set(s(k).split(',').map(x => x.trim()).filter(Boolean))];
    const location = ev ? s('location') : '';
    const status = it.status === 'manual' ? 'manual' : (st => (st === 'ok' ? 'edited' : st))(scanStatus(it.kind, { date, endDate }, todayBrussels()));
    await updateStatsItem(db, it.id, { title, subtitle: s('subtitle'), date, endDate, mainTheme: main, otherThemes: list('otherThemes').filter(t => t !== main).join(', '), type: s('type'), location, locationGroup: locationGroup(location),
      people: list('people').join(', '), network: list('network').join(', '), notes: s('notes') }, status);
    revalidatePath('/stats', 'layout');
    return { ok: true, message: status === 'old' ? `Saved. The date is before ${STATS_FIRST_YEAR}: this row is left out of the statistics.` : status === 'upcoming' ? 'Saved. This event is not over yet: it is not counted until it is.' : 'Saved. This row is kept as you corrected it.' };
  } catch (e) { return fail(e); }
}

/** Queues again every page of a kind (what='all') or only the pages in error (what='errors'). */
export async function requeueAction(kind: string, what: string): Promise<StatsResult> {
  try {
    await admin();
    if (!isKind(kind)) return { ok: false, message: 'Unknown kind.' };
    if (what === 'all') await requeueKind(db, kind); else await requeueErrors(db, kind);
    revalidatePath('/stats', 'layout');
    return { ok: true, message: what === 'all' ? 'Every page is queued again: run “Scan next batch” until nothing is waiting.' : 'The pages in error are queued again.' };
  } catch (e) { return fail(e); }
}

// ---- translations (typed by hand)
export async function addTranslationAction(_prev: StatsResult | null, f: FormData): Promise<StatsResult> {
  try {
    const u = await admin();
    const s = (k: string) => String(f.get(k) ?? '').trim();
    const title = s('title'), link = s('link'), date = s('date'), original = s('original');
    if (!title) return { ok: false, message: 'Please give the title.' };
    const language = s('language');
    if (language && !(await listOptions(db)).some(o => o.kind === 'stats_language' && o.active && o.value === language)) return { ok: false, message: 'Please choose the language in the list (add it in the Lists tab if it is missing).' };
    if (link && !/^https?:\/\//i.test(link)) return { ok: false, message: 'The link must start with http:// or https://' };
    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return { ok: false, message: 'The date is not valid.' };
    let originalTitle = original, originalLink = '';
    if (original) {
      const pubs = await listCountedItems(db, 'publication');
      const norm = (x: string) => x.replace(/[?#].*$/, '').replace(/\/+$/, '').toLowerCase();
      const hit = pubs.find(p => norm(p.link) === norm(original)) ?? pubs.find(p => p.title.toLowerCase() === original.toLowerCase());
      if (hit) { originalTitle = hit.title; originalLink = hit.link; } else if (/^https?:\/\//i.test(original)) { originalTitle = ''; originalLink = original; }
    }
    await addTranslation(db, { title, language, link, date, originalTitle, originalLink, notes: s('notes'), createdBy: u.name });
    revalidatePath('/stats/translations'); revalidatePath('/stats/publications');
    return { ok: true, message: `“${title}” added.` };
  } catch (e) { return fail(e); }
}
export async function deleteTranslationAction(id: number): Promise<StatsResult> {
  try { await admin(); await deleteTranslation(db, id); revalidatePath('/stats/translations'); revalidatePath('/stats/publications'); return { ok: true, message: 'Deleted.' }; } catch (e) { return fail(e); }
}

// ---- publications or events typed by hand (several documents on one page, or a page the scan cannot read)
export async function addManualItemAction(_prev: StatsResult | null, f: FormData): Promise<StatsResult> {
  try {
    await admin();
    const s = (k: string) => String(f.get(k) ?? '').trim();
    const kind = s('kind'), title = s('title'), date = s('date'), endDate = s('endDate'), page = s('link'), main = s('mainTheme');
    if (!isKind(kind)) return { ok: false, message: 'Please choose publication or event.' };
    if (!title) return { ok: false, message: 'Please give the title.' };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { ok: false, message: 'Please give the date (the start date for an event).' };
    if (endDate && (!/^\d{4}-\d{2}-\d{2}$/.test(endDate) || endDate < date)) return { ok: false, message: 'The end date is not valid.' };
    if (page && !/^https?:\/\//i.test(page)) return { ok: false, message: 'The page address must start with http:// or https://' };
    if (main && !STATS_MAIN_THEMES.includes(main)) return { ok: false, message: 'Unknown main theme.' };
    if (kind === 'event' && !EVENT_TYPE_NAMES.includes(s('type'))) return { ok: false, message: 'Please choose the event type.' };
    const location = kind === 'event' ? s('location') : '';
    const link = (page.replace(/#.*$/, '') || 'manual') + '#manual-' + Date.now().toString(36);
    await addManualItem(db, { kind, title, date, endDate: kind === 'event' ? endDate : '', mainTheme: main, otherThemes: '', type: s('type'), location, locationGroup: locationGroup(location), people: '', network: s('network').split(',').map(x => x.trim()).filter(Boolean).join(', '), link, notes: s('notes') });
    revalidatePath('/stats', 'layout');
    return { ok: true, message: `“${title}” added to the statistics.` };
  } catch (e) { return fail(e); }
}
export async function deleteManualItemAction(id: number): Promise<StatsResult> {
  try { await admin(); await deleteManualItem(db, id); revalidatePath('/stats', 'layout'); return { ok: true, message: 'Deleted.' }; } catch (e) { return fail(e); }
}

// ---- sub-entries: the documents inside one page
async function pageRow(id: number) {
  const it = await getStatsItem(db, id);
  if (!it || !isKind(it.kind)) throw new Error('This row no longer exists.');
  if (it.status === 'manual' || !it.link.startsWith('http')) throw new Error('Only a page read on the website can hold sub-entries.');
  return it;
}
export async function findDocumentsAction(id: number): Promise<StatsResult & { docs?: PageDoc[] }> {
  try {
    await admin();
    const docs = await pageDocuments((await pageRow(id)).link);
    return { ok: true, docs, message: docs.length ? `${docs.length} PDF(s) found. Untick what is not a publication.` : 'No PDF with a title found on this page: type the sub-entries below.' };
  } catch (e) { return fail(e); }
}
export async function addSubItemsAction(id: number, list: { url: string; title: string; authors: string; date: string; type: string }[]): Promise<StatsResult> {
  try {
    await admin();
    const it = await pageRow(id);
    if (list.some(d => !d.title.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(d.date))) return { ok: false, message: 'Each sub-entry needs a title and a date.' };
    let added = 0;
    for (const [i, d] of list.entries()) {
      // the address of the PDF is kept after "#manual-", so the same document cannot be added twice
      const key = /^https?:/i.test(d.url) ? encodeURIComponent(d.url) : `${Date.now().toString(36)}-${i}`;
      const res = await addManualItem(db, { kind: it.kind as ItemKind, title: d.title.trim(), date: d.date, endDate: '', mainTheme: it.mainTheme, otherThemes: it.otherThemes, type: d.type.trim(),
        location: it.location, locationGroup: it.locationGroup, people: d.authors.trim(), network: it.network, link: `${it.link.replace(/#.*$/, '')}#manual-${key}`, notes: '' });
      added += res.length;
    }
    revalidatePath('/stats', 'layout');
    return { ok: true, message: `${added} sub-entr${added === 1 ? 'y' : 'ies'} added. The page itself is no longer counted.` };
  } catch (e) { return fail(e); }
}
export async function setSubTypeAction(id: number, type: string): Promise<StatsResult> {
  try { await admin(); await setManualType(db, id, type.trim().slice(0, 80)); revalidatePath('/stats', 'layout'); return { ok: true, message: 'Type saved.' }; } catch (e) { return fail(e); }
}
