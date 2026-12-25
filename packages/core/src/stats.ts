// Statistics of the publications and events (rules of the Google Sheet dashboards). Pure functions.
import { STATS_MAIN_THEMES, STATS_SUB_THEMES, LOCATION_GROUPS, locationGroup } from './scan';
import { withoutContainers } from './subitems';

export const STATS_FIRST_YEAR = 2022;      // older dates are ignored in every statistic
export const NETWORK_TOP = 30;
export const NETWORK_TOP_PER_THEME = 10;
export const NO_TYPE = '(no type)';
export const NOT_DETERMINED = '(not determined)';
export const TRANSLATIONS = 'Translations';
export const EVENT_TYPE_NAMES = ['Public event', 'Expert meeting', 'Training'];
const EXPERT = ['expert meeting', 'expert meeting - hybrid', 'closed-door', 'expert-meeting', 'hybrid - expert meeting', 'stakeholder meeting'];
const TRAINING = ['training', 'closed-door workshop'];

/** location: when given, the location group is worked out from it again (so a change of rule applies to the rows already read). */
export type StatRow = { date: string; type: string; mainTheme: string; network: string; locationGroup: string; location?: string; link?: string; status?: string };
export type Count = { name: string; count: number };
export type PerYear = Record<string, Record<number, number>>;
export type Stats = {
  kind: 'publications' | 'events';
  total: number; dated: number; undated: number; translations: number;
  years: number[];
  perYear: Record<number, number>; translationsPerYear: Record<number, number>;
  /** items per month (index 0 to 11) of each year, translations not included */
  monthPerYear: Record<number, number[]>;
  period: Record<number, [number, number]>; translationsPeriod: Record<number, [number, number]>;
  types: Count[]; noType: number; typePerYear: PerYear;
  themes: Count[]; themePerYear: PerYear;
  networks: Count[]; networkPerYear: PerYear; networksSince: string[]; networksByTheme: Record<string, Count[]>; networksByThemePerYear: Record<string, PerYear>;
  locations: Count[]; locationPerYear: PerYear;
  eventTypes: Count[]; eventTypePerYear: PerYear;
};

/** Main theme a theme name belongs to (a main theme or one of its sub-themes), '' when unknown or when there are several. */
export function foldTheme(name: string): string {
  const w = String(name).trim().toLowerCase();
  for (const main of STATS_MAIN_THEMES) if (main.toLowerCase() === w || (STATS_SUB_THEMES[main] || []).some(t => t.toLowerCase() === w)) return main;
  return '';
}
/** Dashboard type of the raw Type value of an event (case does not matter). */
export function eventTypeGroup(type: string): string {
  const t = String(type || '').trim().toLowerCase();
  if (EXPERT.includes(t)) return 'Expert meeting';
  if (TRAINING.includes(t)) return 'Training';
  return 'Public event';
}
const sortDesc = (counts: Record<string, number>, first?: string[]): Count[] =>
  (first ?? Object.keys(counts)).map(name => ({ name, count: counts[name] || 0 })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
const bump = (m: PerYear, key: string, year: number | null) => { if (year === null) return; (m[key] ??= {})[year] = (m[key][year] || 0) + 1; };
const yearOf = (d: string) => (/^\d{4}-\d{2}-\d{2}$/.test(d) ? +d.slice(0, 4) : null);
const half = (d: string) => (+d.slice(5, 7) <= 8 ? 0 : 1);

export function computeStats(kind: 'publications' | 'events', all: StatRow[], translations: { date: string }[] = []): Stats {
  const rows = withoutContainers(all).filter(r => { const y = yearOf(r.date); return y === null || y >= STATS_FIRST_YEAR; });
  const tr = kind === 'publications' ? translations.filter(r => { const y = yearOf(r.date); return y === null || y >= STATS_FIRST_YEAR; }) : [];
  const perYear: Record<number, number> = {}, translationsPerYear: Record<number, number> = {}, monthPerYear: Record<number, number[]> = {};
  const period: Record<number, [number, number]> = {}, translationsPeriod: Record<number, [number, number]> = {};
  const typeCount: Record<string, number> = {}, themeCount: Record<string, number> = {}, netAll: Record<string, number> = {}, netSince: Record<string, number> = {};
  const locCount: Record<string, number> = {}, evCount: Record<string, number> = {};
  const typePerYear: PerYear = {}, themePerYear: PerYear = {}, networkPerYear: PerYear = {}, locationPerYear: PerYear = {}, eventTypePerYear: PerYear = {};
  const netTheme: Record<string, Record<string, number>> = {}, netThemeYear: Record<string, PerYear> = {};
  STATS_MAIN_THEMES.forEach(t => { themeCount[t] = 0; netTheme[t] = {}; netThemeYear[t] = {}; });
  let noType = 0, dated = 0;
  const years = new Set<number>();

  for (const r of rows) {
    const y = yearOf(r.date);
    if (y !== null) { dated++; years.add(y); perYear[y] = (perYear[y] || 0) + 1; (period[y] ??= [0, 0])[half(r.date)]++; (monthPerYear[y] ??= Array(12).fill(0))[+r.date.slice(5, 7) - 1]++; }
    const type = r.type.trim();
    if (type) { typeCount[type] = (typeCount[type] || 0) + 1; bump(typePerYear, type, y); } else { noType++; bump(typePerYear, NO_TYPE, y); }
    const main = foldTheme(r.mainTheme);
    const themeKey = main || NOT_DETERMINED;
    themeCount[themeKey] = (themeCount[themeKey] || 0) + 1;
    bump(themePerYear, themeKey, y);
    if (kind === 'events') {
      const g = ((r.location ? locationGroup(r.location) : '') || r.locationGroup).trim() || '(no location)';
      locCount[g] = (locCount[g] || 0) + 1; bump(locationPerYear, g, y);
      if (y !== null) { const eg = eventTypeGroup(type); evCount[eg] = (evCount[eg] || 0) + 1; bump(eventTypePerYear, eg, y); }
    }
    const since = y !== null && y >= STATS_FIRST_YEAR;
    uniq(r.network.split(',').map(n => n.trim()).filter(Boolean)).forEach(n => {
      netAll[n] = (netAll[n] || 0) + 1;
      if (since) { netSince[n] = (netSince[n] || 0) + 1; bump(networkPerYear, n, y); if (main) { netTheme[main][n] = (netTheme[main][n] || 0) + 1; bump(netThemeYear[main], n, y); } }
    });
  }
  for (const r of tr) {
    const y = yearOf(r.date);
    if (y === null) continue;
    years.add(y); translationsPerYear[y] = (translationsPerYear[y] || 0) + 1; (translationsPeriod[y] ??= [0, 0])[half(r.date)]++;
  }
  const yearList = [...years].sort((a, b) => a - b);
  const filled: number[] = [];
  if (yearList.length) for (let y = yearList[0]; y <= yearList[yearList.length - 1]; y++) filled.push(y);
  const typeList = sortDesc(typeCount);
  if (tr.length) typeList.push({ name: TRANSLATIONS, count: tr.length });
  const themeList = [...sortDesc(themeCount, STATS_MAIN_THEMES)];
  if (themeCount[NOT_DETERMINED]) themeList.push({ name: NOT_DETERMINED, count: themeCount[NOT_DETERMINED] });
  const topSince = sortDesc(netSince).slice(0, NETWORK_TOP).map(c => c.name);
  return {
    kind, total: rows.length, dated, undated: rows.length - dated, translations: tr.length,
    years: filled, perYear, translationsPerYear, monthPerYear, period, translationsPeriod,
    types: typeList, noType, typePerYear,
    themes: themeList, themePerYear,
    networks: sortDesc(netAll).slice(0, NETWORK_TOP), networkPerYear, networksSince: topSince,
    networksByTheme: Object.fromEntries(STATS_MAIN_THEMES.map(t => [t, sortDesc(netTheme[t]).slice(0, NETWORK_TOP_PER_THEME)])), networksByThemePerYear: netThemeYear,
    locations: sortDesc(locCount, [...LOCATION_GROUPS, '(no location)']).filter(c => c.count > 0), locationPerYear,
    eventTypes: sortDesc(evCount, EVENT_TYPE_NAMES), eventTypePerYear,
  };
}
const uniq = <T,>(a: T[]) => a.filter((v, i) => a.indexOf(v) === i);

/** Status of a page that has just been read: before the first year of the statistics = old (left out), event not over = upcoming, otherwise ok. today = YYYY-MM-DD. */
export function scanStatus(kind: 'publication' | 'event', r: { date: string; endDate: string }, today: string): 'ok' | 'upcoming' | 'old' {
  if (r.date && r.date < `${STATS_FIRST_YEAR}-01-01`) return 'old';
  const end = r.endDate || r.date;
  return kind === 'event' && end !== '' && end >= today ? 'upcoming' : 'ok';
}

/** Where a theme name belongs: its main theme, and whether it is a sub-theme ('' when unknown). */
export function themeInfo(name: string): { main: string; sub: boolean } {
  const main = foldTheme(name);
  return { main, sub: !!main && main.toLowerCase() !== String(name).trim().toLowerCase() };
}
