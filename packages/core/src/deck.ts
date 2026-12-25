// The PowerPoint of the statistics: the content of the deck (same figures as the pages) and its layout in slides. Pure functions.
import { MONTH_ABBR, THEME_COLORS } from './config';
import { EXPECTED_COLOR, LOCATION_COLORS, MONTH_COLORS, QUARTER_COLORS, RED, TRANS_COLOR, TYPE_COLORS, colorFor, tint } from './colors';
import type { Expected } from './expected';
import { STATS_MAIN_THEMES } from './scan';
import { EVENT_TYPE_NAMES, NOT_DETERMINED, STATS_FIRST_YEAR, TRANSLATIONS, type PerYear, type Stats } from './stats';

export type DeckSeries = { name: string; color: string; values: number[] };
export type DeckChart =
  | { type: 'column'; categories: string[]; series: DeckSeries[] }
  | { type: 'bar'; categories: string[]; series: DeckSeries[] } // horizontal, the largest at the top
  | { type: 'pie'; slices: { label: string; value: number; color: string }[] };
export type DeckTable = { head: string[]; rows: (string | number)[][]; headColors?: Record<number, string>; rowColors?: Record<number, string>; headFill?: string };
export type DeckItem = { kind: 'chart'; title: string; chart: DeckChart } | { kind: 'table'; title: string; table: DeckTable };
export type DeckCard = { label: string; value: string; note: string; noteColor?: string };
export type Deck = { title: string; subtitle: string; date: string; cards: DeckCard[]; sections: { name: string; items: DeckItem[] }[] };

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const pct = (n: number, total: number) => (total ? `${Math.round((n / total) * 1000) / 10}%` : '');
const themeCol = (n: string) => THEME_COLORS[n] ?? (n.startsWith('(') ? '#b6bfcf' : '#6b7280');
const yearsTable = (rows: string[], years: number[], data: PerYear, head0: string) => ({ head: [head0, ...years.map(String), 'Total'], rows: rows.map(r => [r, ...years.map(y => data[r]?.[y] ?? 0), sum(years.map(y => data[r]?.[y] ?? 0))]) });

/** Type (of a publication, or of an event): pies, table and columns per year, with the expected items and the translations. */
function typeItems(noun: string, doneLabel: string, names: string[], published: Record<string, number>, perYear: PerYear, expBy: Record<string, number>, ys: number[], ey: number, hasExp: boolean,
  trans: { total: number; perYear: Record<number, number> } | undefined, colorOf: (n: string) => string): DeckItem[] {
  const exp = (n: string) => (hasExp ? expBy[n] ?? 0 : 0);
  const grand = sum(names.map(n => (published[n] ?? 0) + exp(n))) + (trans?.total ?? 0);
  const items: DeckItem[] = [{ kind: 'chart', title: `${noun} by type`, chart: { type: 'pie', slices: names.map(n => ({ label: n, value: published[n] ?? 0, color: colorOf(n) })) } }];
  if (hasExp || trans) {
    const slices = names.flatMap(n => [{ label: n, value: published[n] ?? 0, color: colorOf(n) }, { label: `${n} (expected)`, value: exp(n), color: tint(colorOf(n)) }]);
    if (trans?.total) slices.push({ label: TRANSLATIONS, value: trans.total, color: TRANS_COLOR });
    items.push({ kind: 'chart', title: `${noun} by type, with the expected${trans ? ' and the translations' : ''}`, chart: { type: 'pie', slices } });
  }
  const rowColors: Record<number, string> = Object.fromEntries(names.map((n, i) => [i, colorOf(n)]));
  if (trans) rowColors[names.length] = TRANS_COLOR;
  items.push({ kind: 'table', title: `${noun} by type`, table: { head: ['Type', doneLabel, ...(hasExp ? ['Expected'] : []), 'Total', 'Share'], rowColors, headColors: hasExp ? { 2: EXPECTED_COLOR } : undefined,
    rows: [...names.map(n => [n, published[n] ?? 0, ...(hasExp ? [exp(n)] : []), (published[n] ?? 0) + exp(n), pct((published[n] ?? 0) + exp(n), grand)]),
      ...(trans ? [[TRANSLATIONS, trans.total, ...(hasExp ? [''] : []), trans.total, pct(trans.total, grand)]] : []), ['Total', sum(names.map(n => published[n] ?? 0)) + (trans?.total ?? 0), ...(hasExp ? [sum(names.map(exp))] : []), grand, '']] } });
  const cats = [...ys.map(String), ...(hasExp ? [`${ey} + expected`] : [])];
  const series: DeckSeries[] = names.flatMap(n => [
    { name: n, color: colorOf(n), values: [...ys.map(y => perYear[n]?.[y] ?? 0), ...(hasExp ? [perYear[n]?.[ey] ?? 0] : [])] },
    ...(hasExp ? [{ name: `${n} (expected)`, color: tint(colorOf(n)), values: [...ys.map(() => 0), exp(n)] }] : []),
  ]);
  if (trans) series.push({ name: TRANSLATIONS, color: TRANS_COLOR, values: [...ys.map(y => trans.perYear[y] ?? 0), ...(hasExp ? [trans.perYear[ey] ?? 0] : [])] });
  items.push({ kind: 'chart', title: `${noun === 'Events' ? 'Event type' : 'Type of publication'} per year`, chart: { type: 'column', categories: cats, series } });
  const body: (string | number)[][] = names.map(n => [n, ...ys.map(y => perYear[n]?.[y] ?? 0), ...(hasExp ? [(perYear[n]?.[ey] ?? 0) + exp(n)] : [])]);
  if (trans) body.push([TRANSLATIONS, ...ys.map(y => trans.perYear[y] ?? 0), ...(hasExp ? [trans.perYear[ey] ?? 0] : [])]);
  body.push(['Total', ...cats.map((_, i) => sum(body.map(r => Number(r[i + 1]))))]);
  items.push({ kind: 'table', title: `${noun === 'Events' ? 'Event type' : 'Type of publication'} per year`, table: { head: ['Type', ...cats], rows: body, rowColors } });
  return items;
}

/** The deck of publications or events: highlights, then the sections of the dashboard (every chart is followed by its table). */
export function buildDeck(s: Stats, expected: Expected, date: string, nowYear: number): Deck {
  const ev = s.kind === 'events', noun = ev ? 'Events' : 'Publications', done = ev ? 'Already held' : 'Already published', verb = ev ? 'held' : 'published';
  const hasExp = expected.total > 0, ey = expected.year;
  const ys = [...s.years];
  if (hasExp) { if (!ys.length) ys.push(ey); while (ys[ys.length - 1] < ey) ys.push(ys[ys.length - 1] + 1); }
  const last = ys[ys.length - 1], prev = ys[ys.length - 2];
  const exp = (y: number) => (hasExp && y === ey ? expected.total : 0), trY = (y: number) => s.translationsPerYear[y] ?? 0;
  const yearTotal = (y: number) => (s.perYear[y] ?? 0) + trY(y) + exp(y);
  const tot = s.dated + s.translations;

  // ---- highlights
  const cards: DeckCard[] = [];
  if (last) {
    cards.push({ label: `${noun} since ${STATS_FIRST_YEAR}`, value: String(s.total + s.translations), note: `${ys[0]} – ${last}` });
    const d = s.perYear[last] ?? 0, t = trY(last), e = exp(last), total = d + t + e;
    const parts = [`${d} ${verb}`, ...(e ? [`${e} expected`] : []), ...(t ? [`${t} translations`] : [])];
    cards.push({ label: last >= nowYear ? `${last} so far` : String(last), value: String(total), note: (parts.length > 1 ? parts.join(' + ') + ' = ' + total + '. ' : '') + (prev ? `${prev}: ${yearTotal(prev)}` : ''),
      noteColor: prev ? (total >= yearTotal(prev) ? '#2e7d32' : '#c62828') : undefined });
    const lead = (data: PerYear, rows: string[], y: number) => rows.map(r => [r, data[r]?.[y] ?? 0] as [string, number]).sort((a, b) => b[1] - a[1])[0];
    const themeRows = STATS_MAIN_THEMES;
    const lt = lead(s.themePerYear, themeRows, last);
    if (lt && lt[1] > 0) { const pt = prev ? lead(s.themePerYear, themeRows, prev) : undefined; cards.push({ label: `Leading main theme · ${last}`, value: lt[0], note: `${lt[1]} ${noun.toLowerCase()}${pt && pt[1] > 0 ? (pt[0] === lt[0] ? ` · same as in ${prev}` : ` · ${prev}: ${pt[0]}`) : ''}` }); }
    const ln = lead(s.networkPerYear, s.networksSince, last);
    if (ln && ln[1] > 0) { const pn = prev ? lead(s.networkPerYear, s.networksSince, prev) : undefined; cards.push({ label: `Leading network · ${last}`, value: ln[0], note: `${ln[1]} ${noun.toLowerCase()}${pn && pn[1] > 0 ? (pn[0] === ln[0] ? ` · same as in ${prev}` : ` · ${prev}: ${pn[0]}`) : ''}` }); }
  }

  const sections: Deck['sections'] = [];
  // ---- evolution
  const evo: DeckItem[] = [];
  evo.push({ kind: 'chart', title: `${noun} per year`, chart: { type: 'column', categories: ys.map(String), series: [{ name: done, color: RED, values: ys.map(y => s.perYear[y] ?? 0) },
    ...(ev ? [] : [{ name: 'Translations', color: TRANS_COLOR, values: ys.map(trY) }]), ...(hasExp ? [{ name: 'Expected (until 31 Dec)', color: EXPECTED_COLOR, values: ys.map(exp) }] : [])] } });
  const yh: Record<number, string> = {}; if (!ev) yh[2] = TRANS_COLOR; if (hasExp) yh[ev ? 2 : 3] = EXPECTED_COLOR;
  evo.push({ kind: 'table', title: `${noun} per year`, table: { head: ['Year', done, ...(ev ? [] : ['Translations']), ...(hasExp ? ['Expected'] : []), 'Total'], headColors: yh,
    rows: [...ys.map(y => [String(y), s.perYear[y] ?? 0, ...(ev ? [] : [trY(y)]), ...(hasExp ? [exp(y) || ''] : []), yearTotal(y)]), ['Total', s.dated, ...(ev ? [] : [s.translations]), ...(hasExp ? [expected.total] : []), tot + expected.total]] } });
  const cols = ys.flatMap(y => [`${y} Jan–Aug`, `${y} Sep–Dec`, ...(!ev && trY(y) ? [`${y} Translations`] : [])]);
  const pv = (f: (y: number, k: 'a' | 'b' | 't') => number) => ys.flatMap(y => [f(y, 'a'), f(y, 'b'), ...(!ev && trY(y) ? [f(y, 't')] : [])]);
  evo.push({ kind: 'chart', title: `${noun} by period of the year`, chart: { type: 'column', categories: cols, series: [
    { name: done, color: RED, values: pv((y, k) => (k === 'a' ? s.period[y]?.[0] ?? 0 : k === 'b' ? s.period[y]?.[1] ?? 0 : 0)) },
    ...(ev ? [] : [{ name: 'Translations', color: TRANS_COLOR, values: pv((y, k) => (k === 't' ? trY(y) : 0)) }]),
    ...(hasExp ? [{ name: 'Expected (until 31 Dec)', color: EXPECTED_COLOR, values: pv((y, k) => (y === ey ? (k === 'a' ? expected.period[0] : k === 'b' ? expected.period[1] : 0) : 0)) }] : [])] } });
  const ph: Record<number, string> = {}; if (!ev) ph[3] = TRANS_COLOR; if (hasExp) { ph[ev ? 3 : 4] = EXPECTED_COLOR; ph[ev ? 4 : 5] = EXPECTED_COLOR; }
  evo.push({ kind: 'table', title: `${noun} by period of the year`, table: { head: ['Year', 'January–August', 'September–December', ...(ev ? [] : ['Translations']), ...(hasExp ? ['Expected Jan–Aug', 'Expected Sep–Dec'] : []), 'Total'], headColors: ph,
    rows: ys.map(y => { const p = s.period[y] ?? [0, 0], e: [number, number] = hasExp && y === ey ? expected.period : [0, 0];
      return [String(y), p[0], p[1], ...(ev ? [] : [trY(y)]), ...(hasExp ? (y === ey ? [e[0], e[1]] : ['', '']) : []), p[0] + p[1] + trY(y) + e[0] + e[1]]; }) } });
  const months = Array.from({ length: 12 }, (_, m) => sum(Object.values(s.monthPerYear).map(a => a[m])));
  const quarters = [0, 1, 2, 3].map(q => sum(months.slice(q * 3, q * 3 + 3)));
  evo.push({ kind: 'chart', title: `${noun} by quarter (${done.toLowerCase()}, all years)`, chart: { type: 'pie', slices: ['Q1 (Jan–Mar)', 'Q2 (Apr–Jun)', 'Q3 (Jul–Sep)', 'Q4 (Oct–Dec)'].map((label, i) => ({ label, value: quarters[i], color: QUARTER_COLORS[i] })) } });
  evo.push({ kind: 'chart', title: `${noun} by month (${done.toLowerCase()}, all years)`, chart: { type: 'pie', slices: MONTH_ABBR.map((label, i) => ({ label, value: months[i], color: MONTH_COLORS[i] })) } });
  sections.push({ name: 'Evolution', items: evo });

  // ---- locations (events)
  if (ev) sections.push({ name: 'Locations', items: [
    { kind: 'chart', title: 'Events by location', chart: { type: 'pie', slices: s.locations.map(c => ({ label: c.name, value: c.count, color: colorFor(c.name, LOCATION_COLORS) })) } },
    { kind: 'table', title: 'Events by location', table: { head: ['Location', 'Count', 'Share'], rows: s.locations.map(c => [c.name, c.count, pct(c.count, s.total)]), rowColors: Object.fromEntries(s.locations.map((c, i) => [i, colorFor(c.name, LOCATION_COLORS)])) } },
    { kind: 'chart', title: 'Location per year', chart: { type: 'column', categories: ys.map(String), series: s.locations.map(c => ({ name: c.name, color: colorFor(c.name, LOCATION_COLORS), values: ys.map(y => s.locationPerYear[c.name]?.[y] ?? 0) })) } },
    { kind: 'table', title: 'Location per year', table: { ...yearsTable(s.locations.map(c => c.name), ys, s.locationPerYear, 'Location'), rowColors: Object.fromEntries(s.locations.map((c, i) => [i, colorFor(c.name, LOCATION_COLORS)])) } },
  ] });

  // ---- types
  const typeNames = ev ? EVENT_TYPE_NAMES : [...s.types.filter(c => c.name !== TRANSLATIONS).map(c => c.name), ...expected.byType.map(c => c.name).filter(n => !s.types.some(c => c.name === n)), ...(s.noType ? ['(no type)'] : [])];
  const published: Record<string, number> = Object.fromEntries((ev ? s.eventTypes : s.types).map(c => [c.name, c.count])); if (!ev && s.noType) published['(no type)'] = s.noType;
  sections.push({ name: ev ? 'Event types' : 'Types of publication', items: typeItems(noun, done, typeNames, published, ev ? s.eventTypePerYear : s.typePerYear, Object.fromEntries(expected.byType.map(c => [c.name, c.count])), ys, ey, hasExp,
    ev ? undefined : { total: s.translations, perYear: s.translationsPerYear }, n => colorFor(n, TYPE_COLORS)) });

  // ---- main themes
  sections.push({ name: 'Main themes', items: [
    { kind: 'chart', title: `${noun} by main theme`, chart: { type: 'pie', slices: s.themes.map(c => ({ label: c.name, value: c.count, color: themeCol(c.name) })) } },
    { kind: 'table', title: `${noun} by main theme`, table: { head: ['Main theme', 'Count', 'Share'], rows: s.themes.map(c => [c.name, c.count, pct(c.count, s.total)]), rowColors: Object.fromEntries(s.themes.map((c, i) => [i, themeCol(c.name)])) } },
    { kind: 'table', title: 'Main theme per year', table: { ...yearsTable(s.themes.map(c => c.name), ys, s.themePerYear, 'Main theme'), rowColors: Object.fromEntries(s.themes.map((c, i) => [i, themeCol(c.name)])) } },
  ] });

  // ---- networks
  const nets: DeckItem[] = [
    { kind: 'chart', title: 'Top networks', chart: { type: 'bar', categories: s.networks.map(c => c.name), series: [{ name: noun, color: RED, values: s.networks.map(c => c.count) }] } },
    { kind: 'table', title: 'Top networks', table: { head: ['Network', 'Count'], rows: s.networks.map(c => [c.name, c.count]) } },
    { kind: 'table', title: 'Top networks per year', table: yearsTable(s.networksSince, ys, s.networkPerYear, 'Network') },
  ];
  for (const t of STATS_MAIN_THEMES) {
    const list = s.networksByTheme[t] ?? [];
    if (list.length) nets.push({ kind: 'table', title: `Networks · ${t}`, table: { ...yearsTable(list.map(c => c.name), ys, s.networksByThemePerYear[t] ?? {}, 'Network'), headFill: themeCol(t) } });
  }
  sections.push({ name: 'Networks', items: nets });

  void NOT_DETERMINED;
  return { title: `${noun} statistics`, subtitle: `Foundation for European Progressive Studies · from ${STATS_FIRST_YEAR}`, date, cards, sections };
}

// ---------------------------------------------------------------- layout in slides
export const SLIDE_W = 720, SLIDE_H = 405; // points (16:9)
export const BODY = { x: 35, y: 79, w: 650, h: 300 };
const MAX_ROWS = 12, MAX_TABLE_H = 285;
export type SlidePlan =
  | { kind: 'title' } | { kind: 'highlights' } | { kind: 'section'; number: string; name: string }
  | { kind: 'chart'; title: string; chart: DeckChart }
  | { kind: 'table'; title: string; table: DeckTable; rows: (string | number)[][]; page: number; pages: number; font: number };

/** Width of each column: equal, except that the first column (the names) is wider when there are 4 columns or more. */
export function colWidths(t: DeckTable): number[] {
  const n = t.head.length;
  if (n < 4) return Array(n).fill(BODY.w / n);
  const first = BODY.w * 0.28;
  return [first, ...Array(n - 1).fill((BODY.w - first) / (n - 1))];
}
const longestWord = (v: string | number) => Math.max(1, ...String(v).split(/\s+/).map(w => w.length));
/** Font size of a table: the longest word of each column must fit in the column (equal widths), never below 5.5 pt. */
export function tableFont(t: DeckTable): number {
  const w = colWidths(t);
  let f = 8;
  t.head.forEach((h, c) => { const need = Math.max(longestWord(h), ...t.rows.map(r => longestWord(r[c] ?? ''))); f = Math.min(f, (w[c] - 10) / (need * 0.58)); });
  return Math.max(5.5, Math.floor(f * 2) / 2);
}
const rowHeight = (cells: (string | number)[], font: number, w: number[]) => Math.max(...cells.map((c, i) => Math.ceil((String(c).length * font * 0.56) / (w[i] - 10)))) * font * 1.3 + 7;
/** Rows split in balanced pages of at most 12 rows (fewer when long texts would not fit above the footer). */
export function paginate(t: DeckTable, font: number): (string | number)[][][] {
  const colW = colWidths(t), n = t.rows.length;
  if (!n) return [[]];
  for (let max = MAX_ROWS; max >= 3; max--) {
    const pages = Math.ceil(n / max), per = Math.ceil(n / pages), out: (string | number)[][][] = [];
    for (let i = 0; i < n; i += per) out.push(t.rows.slice(i, i + per));
    const head = rowHeight(t.head, font, colW);
    if (out.every(p => head + sum(p.map(r => rowHeight(r, font, colW))) <= MAX_TABLE_H) || max === 3) return out;
  }
  return [t.rows];
}
/** Every slide of the deck in order (title, highlights, then each section with its divider, charts and tables). */
export function planDeck(deck: Deck): SlidePlan[] {
  const out: SlidePlan[] = [{ kind: 'title' }];
  if (deck.cards.length) out.push({ kind: 'highlights' });
  deck.sections.forEach((sec, i) => {
    out.push({ kind: 'section', number: String(i + 1).padStart(2, '0'), name: sec.name });
    for (const it of sec.items) {
      if (it.kind === 'chart') { out.push({ kind: 'chart', title: it.title, chart: it.chart }); continue; }
      const font = tableFont(it.table), pages = paginate(it.table, font);
      pages.forEach((rows, p) => out.push({ kind: 'table', title: it.title, table: it.table, rows, page: p + 1, pages: pages.length, font }));
    }
  });
  return out;
}
