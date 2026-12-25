import { DISCOVERY, SITE_ORIGIN, absolute, anchors, isItemUrl, parsePage, parseDocuments, sitemapLocs, uniq, type ItemKind, type ScanResult } from '@feps/core';

// Cloudflare Workers limits the number of requests of one run: every method of discovery stops after MAX_REQUESTS.
const MAX_REQUESTS = 40;
const HEADERS = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36', 'Accept-Language': 'en' };

async function get(url: string, log: string[], budget: { n: number }): Promise<{ code: number; text: string }> {
  if (budget.n >= MAX_REQUESTS) { log.push(`stopped: more than ${MAX_REQUESTS} requests`); return { code: 0, text: '' }; }
  budget.n++;
  try {
    const res = await fetch(url, { headers: HEADERS, redirect: 'follow' });
    log.push(`GET ${url} → ${res.status}`);
    return { code: res.status, text: res.status === 200 ? await res.text() : '' };
  } catch (e) { log.push(`GET ${url} → error: ${e instanceof Error ? e.message : e}`); return { code: 0, text: '' }; }
}

async function fromSitemaps(kind: ItemKind, log: string[]) {
  const budget = { n: 0 }, word = new RegExp(DISCOVERY[kind].word, 'i');
  let maps: string[] = [];
  for (const root of ['/sitemap_index.xml', '/wp-sitemap.xml', '/sitemap.xml']) {
    const r = await get(SITE_ORIGIN + root, log, budget);
    if (r.code === 200) maps = maps.concat(sitemapLocs(r.text).filter(u => /\.xml(\?.*)?$/i.test(u) && word.test(u)));
  }
  if (!maps.length) maps.push(`${SITE_ORIGIN}/${DISCOVERY[kind].word}-sitemap.xml`);
  const urls: string[] = [];
  for (const m of uniq(maps)) { const r = await get(m, log, budget); if (r.code === 200) sitemapLocs(r.text).filter(u => isItemUrl(kind, u)).forEach(u => urls.push(u)); }
  return uniq(urls);
}
async function fromRestApi(kind: ItemKind, log: string[]) {
  const budget = { n: 0 }, urls: string[] = [];
  for (let page = 1; page <= MAX_REQUESTS; page++) {
    const r = await get(`${SITE_ORIGIN}/wp-json/wp/v2/${DISCOVERY[kind].word}?per_page=100&page=${page}&_fields=link`, log, budget);
    if (r.code !== 200) break;
    let data: unknown;
    try { data = JSON.parse(r.text); } catch { break; }
    if (!Array.isArray(data) || !data.length) break;
    for (const d of data as { link?: string }[]) if (d?.link && isItemUrl(kind, d.link)) urls.push(d.link);
    if (data.length < 100) break;
  }
  return uniq(urls);
}
async function fromArchive(kind: ItemKind, log: string[]) {
  const budget = { n: 0 }, archive = DISCOVERY[kind].archive, seen: Record<string, boolean> = {}, urls: string[] = [];
  for (let page = 1; page <= MAX_REQUESTS; page++) {
    const r = await get(page === 1 ? archive : `${archive}page/${page}/`, log, budget);
    if (r.code !== 200) break;
    const fresh = uniq(anchors(r.text).map(a => absolute(a.href)).filter(u => isItemUrl(kind, u))).filter(u => !seen[u]);
    if (!fresh.length) break;
    fresh.forEach(u => { seen[u] = true; urls.push(u); });
  }
  return urls;
}

/** Addresses of every page of a kind: sitemap, then WordPress REST API, then the archive pages (the first method that finds pages wins). */
export async function discover(kind: ItemKind): Promise<{ method: string; urls: string[]; log: string[] }> {
  const log: string[] = [];
  const methods: [string, (k: ItemKind, l: string[]) => Promise<string[]>][] = [['sitemap', fromSitemaps], ['REST API', fromRestApi], ['archive pages', fromArchive]];
  for (const [name, fn] of methods) {
    try { const urls = await fn(kind, log); log.push(`method ${name}: ${urls.length} page(s)`); if (urls.length) return { method: name, urls, log }; }
    catch (e) { log.push(`method ${name}: error ${e instanceof Error ? e.message : e}`); }
  }
  return { method: '', urls: [], log };
}

/** Downloads and reads one page. Throws a short message when the page cannot be used. */
export async function scanPage(kind: ItemKind, url: string): Promise<ScanResult> {
  const res = await fetch(url, { headers: HEADERS, redirect: 'follow' });
  if (res.status !== 200) throw new Error(`The page answered with code ${res.status}.`);
  const r = parsePage(kind, await res.text(), url);
  if (!r.title) throw new Error('No title found on the page.');
  return r;
}
/** The PDFs linked on one page. */
export async function pageDocuments(url: string) {
  const res = await fetch(url, { headers: HEADERS, redirect: 'follow' });
  if (res.status !== 200) throw new Error(`The page answered with code ${res.status}.`);
  return parseDocuments(await res.text());
}
export const todayBrussels = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Brussels' }).format(new Date());
/** 2026-12-23 -> 23 December 2026 */
export const longDate = (iso: string) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
