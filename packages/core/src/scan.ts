// Scan of feps-europe.eu pages. Pure functions: no DOM, no network, no database (port of feps_import_publication.gs).
import { THEME_COLORS } from './config';

export const SITE_ORIGIN = 'https://feps-europe.eu';
export type ItemKind = 'publication' | 'event';

/** Where to find the addresses of each kind of page. */
export const DISCOVERY: Record<ItemKind, { prefix: string; word: string; archive: string }> = {
  publication: { prefix: SITE_ORIGIN + '/publication/', word: 'publication', archive: SITE_ORIGIN + '/publication/' },
  event: { prefix: SITE_ORIGIN + '/event/', word: 'event', archive: SITE_ORIGIN + '/past-events/' },
};

// The ten main themes of the menu (the statistics use these only) and their sub-themes (a sub-theme counts in its main theme).
export const STATS_MAIN_THEMES = ['Economy', 'Digital', 'Environment', 'World', 'Gender Equality', 'Social', 'Migration', 'Political Europe', 'Democracy', 'Social Democracy'];
export const STATS_SUB_THEMES: Record<string, string[]> = {
  'Economy': ['EU Budget', 'Trade', 'Economic Democracy', 'Investment & growth', 'Taxation', 'Economic Governance', 'Recovery Watch', 'Territorial Cohesion', 'Progressive Economics Network', 'Covid-19 Recovery'],
  'Digital': ['Algorithms & AI', 'AI at work', 'Future of Work', 'Public Services', 'Data'],
  'Environment': ['Energy', 'Circular Economy', 'Climate & Finances', 'Just Transition'],
  'World': ['Peace & Security', 'Africa', 'Ukraine', 'Strategic Autonomy', 'Global governance', 'UNited for', 'Strategic actors', 'Neighbourhood', 'EU External Action'],
  'Gender Equality': ['Care Inequalities', 'Gender-Based Violence', 'Feminist Economy', 'Reproductive justice', 'Feminist Foreign Policy', 'Inclusive Societies'],
  'Social': ['Housing', 'Employment', 'Health', 'Education'],
  'Migration': ['New Pact', 'Progressive Migration Group', 'Narratives & Disinformation', 'External Dimension', 'Integration'],
  'Political Europe': ['Enlargement', 'Future of Europe', 'Transnational parties', 'Brexit'],
  'Democracy': ['Democratic Resilience', 'Youth Participation'],
  'Social Democracy': ['Next Left series', 'Case studies', 'Elections', 'Ideological debate'],
};
/** Sub-themes added in Lists are recognised too (the default ones stay: old pages still carry them). */
export function addStatsSubThemes(map: Record<string, string[]>) {
  for (const [t, subs] of Object.entries(map)) if (STATS_SUB_THEMES[t]) for (const s of subs) if (!STATS_SUB_THEMES[t].includes(s)) STATS_SUB_THEMES[t].push(s);
}
const COLOR_TO_THEME: Record<string, string> = Object.fromEntries(STATS_MAIN_THEMES.map(t => [THEME_COLORS[t].toLowerCase(), t]));

// ---- HTML helpers (regex based)
const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', ndash: '–', mdash: '—', hellip: '…' };
export function decode(s: string): string {
  return String(s)
    .replace(/&#x([0-9a-f]+);/gi, (_m, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_m, d: string) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&([a-z]+);/gi, (m, n: string) => (n.toLowerCase() in NAMED ? NAMED[n.toLowerCase()] : m));
}
export const clean = (html: string) => decode(String(html).replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
export const uniq = <T,>(arr: T[]): T[] => arr.filter((v, i) => arr.indexOf(v) === i);
export const absolute = (href: string) => (href.charAt(0) === '/' ? SITE_ORIGIN + href : href);

function attr(attrs: string, name: string): string {
  const m = new RegExp('(?:^|\\s)' + name + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s"\'>]+))', 'i').exec(attrs);
  if (!m) return '';
  return decode(m[1] ?? m[2] ?? m[3] ?? '').trim();
}
type Anchor = { href: string; inner: string; index: number; end: number };
export function anchors(html: string): Anchor[] {
  const out: Anchor[] = [];
  const re = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) out.push({ href: attr(m[1], 'href'), inner: m[2], index: m.index, end: re.lastIndex });
  return out;
}
const linkTexts = (html: string, hrefPattern: RegExp) => anchors(html).filter(a => hrefPattern.test(a.href)).map(a => clean(a.inner)).filter(t => t.length > 0);
function metaContent(html: string, prop: string): string {
  const re = /<meta\b([^>]*)>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) if ((attr(m[1], 'property') || attr(m[1], 'name')).toLowerCase() === prop.toLowerCase()) return attr(m[1], 'content');
  return '';
}
const cutBefore = (html: string, endRe: RegExp) => { const i = html.search(endRe); return i < 0 ? html : html.slice(0, i); };
function between(html: string, startRe: RegExp, endRe: RegExp): string {
  const m = startRe.exec(html);
  return m ? cutBefore(html.slice(m.index + m[0].length), endRe) : '';
}
function toLines(html: string): string[] {
  const text = html.replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, '').replace(/<\/?(p|div|h[1-6]|li|ul|ol|section|article|header|footer|br|tr|td|time)\b[^>]*>/gi, '\n').replace(/<[^>]+>/g, '');
  return decode(text).split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(l => l.length > 0);
}

// ---- dates (ISO strings YYYY-MM-DD, no time zone problem)
const MONTHS: Record<string, number> = { JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, JUN: 6, JUL: 7, AUG: 8, SEP: 9, OCT: 10, NOV: 11, DEC: 12 };
const iso = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10);

/** "30/09 - 01/10/2026", "25 - 26/09/2024", "30 - 01/10/2026", "23/04/2026", "04 NOV 2026", "08–09 OCT 2026". */
export function parseDateRange(text: string): { start: string; end: string } | null {
  const s = String(text).replace(/[–—]/g, '-').replace(/\s+/g, ' ').trim();
  let m: RegExpExecArray | null;
  if ((m = /^(\d{1,2})(?:\/(\d{1,2}))?\s*-\s*(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s))) {
    const y = +m[5], end = iso(y, +m[4], +m[3]);
    let start: string;
    if (m[2]) { start = iso(y, +m[2], +m[1]); if (start > end) start = iso(y - 1, +m[2], +m[1]); }
    else { start = iso(y, +m[4], +m[1]); if (start > end) start = iso(y, +m[4] - 1, +m[1]); }
    return { start, end };
  }
  if ((m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s))) { const d = iso(+m[3], +m[2], +m[1]); return { start: d, end: d }; }
  if ((m = /^(\d{1,2})(?:\s*([A-Za-z]{3,}))?\s*-\s*(\d{1,2})\s+([A-Za-z]{3,})\s+(\d{4})$/.exec(s))) {
    const endMonth = MONTHS[m[4].slice(0, 3).toUpperCase()];
    const startMonth = m[2] ? MONTHS[m[2].slice(0, 3).toUpperCase()] : endMonth;
    if (!endMonth || !startMonth) return null;
    return { start: iso(+m[5], startMonth, +m[1]), end: iso(+m[5], endMonth, +m[3]) };
  }
  if ((m = /^(\d{1,2})\s+([A-Za-z]{3,})\s+(\d{4})$/.exec(s))) {
    const month = MONTHS[m[2].slice(0, 3).toUpperCase()];
    if (!month) return null;
    const d = iso(+m[3], month, +m[1]);
    return { start: d, end: d };
  }
  return null;
}

// ---- locations
const TIME_RE = /^\d{1,2}[:h.]\d{2}(?:[:.]\d{2})?\s*(?:[-–—]\s*\d{1,2}[:h.]\d{2}(?:[:.]\d{2})?)?(?:\s*(?:CET|CEST|am|pm))?$/i;
const ONLINE_ONLY_RE = /^(?:online|on-line|virtual|webinar|zoom|webex|livestream|microsoft teams|ms teams)(?:\s+(?:event|meeting|webinar|conference|session|call))?$/i;
const NOT_A_PLACE_RE = /^(register|registration|sign\s*up|apply|join|rsvp|watch|livestream|speakers?|authors?|agenda|programme|program|download|network|related|find all|all topics)\b/i;
export const LOCATION_GROUPS = ['FEPS HQ', 'Brussels (outside FEPS HQ)', 'EU (outside Brussels)', 'Outside the EU', 'Online'];
export const UNCLASSIFIED = '(unclassified)';
const EU_COUNTRIES = ['austria', 'belgium', 'bulgaria', 'croatia', 'cyprus', 'czech republic', 'czechia', 'denmark', 'estonia', 'finland', 'france', 'germany', 'greece', 'hungary', 'ireland', 'italy', 'latvia', 'lithuania', 'luxembourg', 'malta', 'netherlands', 'poland', 'portugal', 'romania', 'slovakia', 'slovenia', 'spain', 'sweden'];
const EU_CITIES = ['paris', 'berlin', 'madrid', 'rome', 'lisbon', 'vienna', 'prague', 'warsaw', 'budapest', 'bucharest', 'sofia', 'athens', 'stockholm', 'copenhagen', 'helsinki', 'dublin', 'amsterdam', 'the hague', 'luxembourg', 'riga', 'tallinn', 'vilnius', 'zagreb', 'ljubljana', 'bratislava', 'valletta', 'nicosia', 'strasbourg', 'barcelona', 'milan', 'lyon', 'hamburg', 'munich', 'frankfurt', 'rotterdam', 'porto', 'seville', 'thessaloniki'];
const NON_EU_PLACES = ['ukraine', 'united kingdom', 'uk', 'england', 'scotland', 'turkey', 'serbia', 'norway', 'switzerland', 'iceland', 'usa', 'united states', 'canada', 'moldova', 'georgia', 'armenia', 'albania', 'north macedonia', 'montenegro', 'bosnia', 'kosovo', 'kyiv', 'kiev', 'london', 'geneva', 'istanbul', 'tbilisi', 'chisinau', 'belgrade', 'sarajevo', 'skopje', 'tirana', 'podgorica', 'pristina', 'oslo', 'reykjavik', 'new york', 'washington', 'addis ababa', 'nairobi', 'dakar', 'tunis', 'cairo', 'rabat', 'accra', 'abuja', 'kinshasa'];
const HQ_RE = /feps\s*-?\s*(?:hq|headquarters?)|feps[^,.;:]{0,25}offices?|offices?[^,.;:]{0,10}feps|montoyer|avenue des arts|arts ?(?:-|,)? ?46/;
const TITLE_WORDS_RE = /\b(conference|seminar|meeting|committee|assembly|academy|school|group|council|participation|cycle|videos?|congress|series|forum|debate|dialogue|launch|presentation|roundtable|workshop|course|event|events|agenda|notes|summit)\b/;
const plain = (text: string) => String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const hasWord = (text: string, words: string[]) => words.some(w => new RegExp('(^|[^a-z])' + w + '($|[^a-z])').test(text));
const looksLikeTitle = (p: string) => /:/.test(p) || /\b(?:19|20)\d{2}\b/.test(p) || TITLE_WORDS_RE.test(p) || p.split(/\s+/).length > 8;

/** Group of a location: '' when empty or only an event title, otherwise one of LOCATION_GROUPS or (unclassified). */
export function locationGroup(location: string): string {
  const t = plain(location);
  if (!t) return '';
  if (/(^|[^a-z])(online|on-line|webinar|virtual|zoom|webex|livestream|microsoft teams|ms teams)($|[^a-z])/.test(t)) return 'Online';
  if (HQ_RE.test(t)) return 'FEPS HQ';
  if (/brussels|bruxelles|brussel/.test(t) || (/european parliament|parlement europeen/.test(t) && !/strasbourg/.test(t))) return 'Brussels (outside FEPS HQ)';
  if (hasWord(t, EU_COUNTRIES) || hasWord(t, EU_CITIES)) return 'EU (outside Brussels)';
  const title = looksLikeTitle(t);
  if (hasWord(t, NON_EU_PLACES) || (t.indexOf(',') !== -1 && !title)) return 'Outside the EU';
  return title ? '' : UNCLASSIFIED;
}
function isPlace(text: string): boolean {
  if (text && HQ_RE.test(plain(text)) && text.length <= 120) return true;
  if (text && locationGroup(text) === '') return false;
  if (!text || /^[\d\s-]+$/.test(text) || text.length > 80 || TIME_RE.test(text) || NOT_A_PLACE_RE.test(text)) return false;
  if (parseDateRange(text) || /https?:|@/.test(text) || /[.!?:;]$/.test(text)) return false;
  return text.split(/\s+/).length <= 12;
}
const sameText = (a: string, b: string) => { const k = (t: string) => String(t || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ''); return k(a) !== '' && k(a) === k(b); };
function eventTypeFromText(text: string): string {
  const t = String(text).toLowerCase();
  if (/\btraining\b/.test(t) || /clos(?:ed|e)[\s-]*doors?[\s-]*workshop/.test(t)) return 'Training';
  if (/clos(?:ed|e)[\s-]*doors?|behind closed|private|confidential|invitation[\s-]*only|restricted|\bexperts?\b|stakeholder[\s-]*meeting/.test(t)) return 'Expert meeting';
  return '';
}
function placeAndType(raw: string, title: string) {
  const text = String(raw || '').trim();
  if (!text || NOT_A_PLACE_RE.test(text)) return { location: '', type: '' };
  const tm = /\(([^)]+)\)\s*$/.exec(text);
  const place = text.replace(/\s*\([^)]*\)\s*$/, '').trim().replace(/^(.+?)\s+\1$/i, '$1');
  if (sameText(place, title)) return { location: '', type: '' };
  return { location: isPlace(place) ? (ONLINE_ONLY_RE.test(place) ? 'Online' : place) : '', type: tm ? eventTypeFromText(tm[1]) : '' };
}

// ---- banner, themes, network, related items
function bannerColor(html: string): string {
  const re = /<div\b([^>]*)>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    if ((' ' + attr(m[1], 'class') + ' ').indexOf(' feps-banner ') === -1) continue;
    const c = /background-color\s*:\s*(#[0-9a-f]{3,8})/i.exec(attr(m[1], 'style'));
    return c ? normColor(c[1]) : '';
  }
  return '';
}
function normColor(color: string): string {
  let c = String(color || '').trim().toLowerCase();
  if (/^#[0-9a-f]{3}$/.test(c)) c = '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3];
  return c;
}
/** Automatic excerpt of a page: "First words of the text […]". */
export const isAutoExcerpt = (text: string) => /\[\s*(?:…|\.\.\.)\s*\]\s*$/.test(String(text));
function bannerSubtitle(html: string): string {
  const re = /<div\b([^>]*)>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    if ((' ' + attr(m[1], 'class').replace(/\s+/g, ' ') + ' ').indexOf(' feps-banner-subtitle ') === -1) continue;
    const end = html.indexOf('</div>', re.lastIndex);
    const text = clean(html.slice(re.lastIndex, end < 0 ? html.length : end));
    return isAutoExcerpt(text) ? '' : text;
  }
  return '';
}
function collectBreadcrumbNames(node: unknown, names: string[]) {
  if (Array.isArray(node)) { node.forEach(n => collectBreadcrumbNames(n, names)); return; }
  if (!node || typeof node !== 'object') return;
  const o = node as Record<string, unknown>;
  if (o['@type'] === 'ListItem') { const it = o.item as Record<string, unknown> | string | undefined; const n = o.name ?? (it && typeof it === 'object' ? it.name : undefined); if (typeof n === 'string') names.push(n); }
  Object.keys(o).forEach(k => collectBreadcrumbNames(o[k], names));
}
function detectPrimaryTheme(html: string, themes: string[]): string {
  if (!themes.length || !html) return '';
  const wanted = themes.map(t => t.toLowerCase());
  const re = /<script\b[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    let data: unknown;
    try { data = JSON.parse(m[1]); } catch { continue; }
    const names: string[] = [];
    collectBreadcrumbNames(data, names);
    for (const n of names) { const k = wanted.indexOf(decode(n).trim().toLowerCase()); if (k !== -1) return themes[k]; }
  }
  return '';
}
/** Main theme = primary theme: banner color first, then the SEO breadcrumb, otherwise every level-1 theme of the page. */
function splitThemes(afterH1: string, fullHtml: string) {
  const themes = uniq(linkTexts(cutBefore(afterH1, /All Topics|>\s*(Authors|Speakers)\s*</i), /\/theme\/[^"'\/?#]+/));
  const mapped = COLOR_TO_THEME[bannerColor(fullHtml)] || '';
  let primary = '';
  if (mapped && themes.length) primary = themes.find(t => t.toLowerCase() === mapped.toLowerCase()) || mapped;
  if (!primary) primary = detectPrimaryTheme(fullHtml, themes);
  if (primary) return { main: [primary], other: themes.filter(t => t !== primary) };
  const mainLower = STATS_MAIN_THEMES.map(t => t.toLowerCase());
  return { main: themes.filter(t => mainLower.includes(t.toLowerCase())), other: themes.filter(t => !mainLower.includes(t.toLowerCase())) };
}
type Card = { title: string; url: string };
function parseCards(region: string, kind: ItemKind): Card[] {
  if (!region) return [];
  const hrefRe = new RegExp('\\/' + kind + '\\/[^\\/?#]+');
  const links = anchors(region).filter(a => hrefRe.test(a.href));
  const urls = uniq(links.map(a => absolute(a.href)));
  const titles: string[] = [], ends: number[] = [];
  const reTitle = /<h4[^>]*>([\s\S]*?)<\/h4>/gi;
  let m: RegExpExecArray | null;
  while ((m = reTitle.exec(region)) !== null) { const t = clean(m[1]); if (t) { titles.push(t); ends.push(m.index + m[0].length); } }
  if (titles.length && titles.length === urls.length) return titles.map((t, i) => ({ title: t, url: urls[i] }));
  if (titles.length) return titles.map((t, i) => { const next = links.find(a => a.index >= ends[i] && a.index - ends[i] < 800); return { title: t, url: next ? absolute(next.href) : '' }; });
  return urls.map(u => ({ title: '', url: u }));
}
function parseNetwork(html: string): string[] {
  const names: string[] = [], seen: Record<string, boolean> = {};
  anchors(html).forEach(a => {
    const m = /\/members\/([^\/?#]+)/.exec(a.href);
    if (!m || seen[m[1]]) return;
    seen[m[1]] = true;
    let name = clean(a.inner);
    if (!name) {
      const next = /^\s*(?:<[^>]+>\s*)*([^<]{2,120})/.exec(html.slice(a.end));
      const candidate = next ? clean(next[1]) : '';
      if (candidate && !/^(Related events|Related publications|Find all|Publications|Events)/i.test(candidate)) name = candidate;
    }
    if (!name) { const alt = /\balt\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(a.inner); if (alt) name = decode(alt[1] || alt[2] || '').trim(); }
    if (!name) name = m[1].split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    names.push(name);
  });
  return names;
}
const normUrl = (u: string) => String(u || '').replace(/[?#].*$/, '').replace(/\/+$/, '').toLowerCase();
const cardLines = (cards: Card[]) => cards.map(c => c.title + '\t' + c.url).join('\n');

export type ScanResult = {
  kind: ItemKind; title: string; subtitle: string; date: string; endDate: string; mainTheme: string; otherThemes: string; type: string;
  location: string; locationGroup: string; people: string; network: string; relatedEvents: string; relatedPublications: string;
};

/** Reads the HTML of a publication or event page. */
export function parsePage(kind: ItemKind, html: string, url: string): ScanResult {
  const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html);
  const afterH1 = html.slice(h1 ? h1.index + h1[0].length : 0);
  const title = h1 ? clean(h1[1]) : metaContent(html, 'og:title').replace(/\s+-\s+Foundation for European Progressive Studies$/i, '');
  const lines = toLines(afterH1);
  const themes = splitThemes(afterH1, html);
  const networkHtml = cutBefore(afterH1, />\s*Related events\s*<|>\s*Related publications\s*<|Find all related/i);
  const base = { kind, title, subtitle: bannerSubtitle(html), mainTheme: themes.main.join(', '), otherThemes: themes.other.join(', '), network: parseNetwork(networkHtml).join(', ') };
  const self = normUrl(url);

  if (kind === 'publication') {
    let date = '', type = '';
    for (let i = 0; i < lines.length; i++) {
      const m = /^(.*?)\s*(\d{2})\/(\d{2})\/(\d{4})\s*$/.exec(lines[i]);
      if (m) { date = iso(+m[4], +m[3], +m[2]); type = m[1] || (i > 0 ? lines[i - 1] : ''); break; }
    }
    if (type.length > 40) type = '';
    const people = uniq(linkTexts(cutBefore(afterH1, />\s*Download\s*<|Search author/i), /\/person\/[^"\/]+\/?/));
    const events = parseCards(between(afterH1, />\s*Related events\s*</, /Related publications|Find all related/i), 'event').filter(e => normUrl(e.url) !== self);
    return { ...base, date, endDate: '', type, location: '', locationGroup: '', people: people.join(', '), relatedEvents: cardLines(events), relatedPublications: '' };
  }
  let start = '', end = '', location = '', type = '';
  for (let i = 0; i < lines.length; i++) {
    const range = parseDateRange(lines[i]);
    if (range) {
      start = range.start; end = range.end;
      let j = i + 1;
      while (j < lines.length && TIME_RE.test(lines[j])) j++;
      const place = placeAndType(lines[j] || '', title);
      location = place.location; type = place.type;
      break;
    }
  }
  const speakers = uniq(linkTexts(cutBefore(afterH1, />\s*Agenda\s*<|>\s*Download\s*<|Search speaker|Find all related/i), /\/person\/[^"\/]+\/?/));
  const relEvents = parseCards(between(afterH1, />\s*Related events\s*</, />\s*Related publications\s*<|Find all related/i), 'event').filter(e => normUrl(e.url) !== self);
  const relPubs = parseCards(between(afterH1, />\s*Related publications\s*</, /Find all related/i), 'publication');
  return { ...base, date: start, endDate: end, type, location, locationGroup: locationGroup(location), people: speakers.join(', '), relatedEvents: cardLines(relEvents), relatedPublications: cardLines(relPubs) };
}

// ---- discovery helpers
export const sitemapLocs = (xml: string): string[] => { const out: string[] = []; const re = /<loc>\s*([^<]+?)\s*<\/loc>/gi; let m: RegExpExecArray | null; while ((m = re.exec(xml)) !== null) out.push(decode(m[1])); return out; };
export const isItemUrl = (kind: ItemKind, url: string) => url.indexOf(DISCOVERY[kind].prefix) === 0 && url.length > DISCOVERY[kind].prefix.length && !/\/page\/\d+\/?$/.test(url);
export const itemKindOfUrl = (url: string): ItemKind | null => (isItemUrl('publication', url) ? 'publication' : isItemUrl('event', url) ? 'event' : null);
