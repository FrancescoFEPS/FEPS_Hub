import { LEGACY_PUBLICATION_TYPES, ORGANISERS, PUBLICATION_TYPES, EVENT_TYPES, THEMES } from './config';

/** One calendar entry. Lists (others, subthemes, teams) are stored as "A, B, C" like in the Sheet version. */
export type EntryFields = {
  title: string; type: string; subtype: string;
  exact: string; exactEnd: string; month: string; monthEnd: string; year: string; status: string; dateNote: string;
  tentative: boolean; organiser: string; location: string;
  mainTheme: string; otherThemes: string; subthemes: string;
  description: string; hook: string; comms: string; partners: string; teams: string; notes: string;
};
export type EditKey = keyof EntryFields;

export const FIELD_LABELS: Record<EditKey, string> = {
  exact: 'Exact date', month: 'Month', status: 'Date status', dateNote: 'Date notes', type: 'Type', organiser: 'Lead organiser',
  subtype: 'Sub-type', location: 'Location', title: 'Title', description: 'Description', comms: 'Note to comms',
  mainTheme: 'Main theme', otherThemes: 'Other theme(s)', subthemes: 'Subtheme(s)', partners: 'Partners', teams: 'Team(s)', notes: 'Additional notes',
  exactEnd: 'End date', year: 'Year', tentative: 'Not confirmed (entry)', hook: 'Hook', monthEnd: 'Until month',
};
export const EDIT_KEYS = Object.keys(FIELD_LABELS) as EditKey[];

export const emptyEntry = (): EntryFields => ({
  title: '', type: '', subtype: '', exact: '', exactEnd: '', month: '', monthEnd: '', year: '', status: '', dateNote: '', tentative: false,
  organiser: '', location: '', mainTheme: '', otherThemes: '', subthemes: '', description: '', hook: '', comms: '', partners: '', teams: '', notes: '',
});

const t = (v: unknown) => String(v == null ? '' : v).trim();
const list = (v: unknown): string[] => (Array.isArray(v) ? v : typeof v === 'string' ? v.split(', ') : []).map(t).filter(Boolean);
export const splitList = (s: string) => (s ? s.split(', ') : []);
export const pickFields = (o: EntryFields): EntryFields => Object.fromEntries(EDIT_KEYS.map(k => [k, o[k]])) as EntryFields;

/** Cleans what the form sends: drops fields that make no sense for the type, orders lists. */
export function normalizeEntry(e: Record<string, unknown>): EntryFields {
  const main = t(e.mainTheme);
  const order = Object.keys(THEMES);
  const others = list(e.otherThemes).filter(x => x !== main && THEMES[x]).sort((a, b) => order.indexOf(a) - order.indexOf(b));
  const themeSet = [main, ...others];
  const allSubs = order.flatMap(th => THEMES[th].map(sb => th + ' › ' + sb));
  // theme first, then the usual order; sub-themes added in Lists come after those of their theme
  const rank = (sv: string) => order.indexOf(sv.split(' › ')[0]) * 1000 + (allSubs.indexOf(sv) < 0 ? 999 : allSubs.indexOf(sv));
  const subs = list(e.subthemes).filter(sv => main && themeSet.includes(sv.split(' › ')[0])).sort((a, b) => rank(a) - rank(b));
  const type = t(e.type), exact = t(e.exact), month = t(e.month);
  return {
    title: t(e.title), type, subtype: type === 'Other' || type === 'Podcast' ? '' : t(e.subtype),
    exact, month, monthEnd: !exact && month && t(e.monthEnd) !== month ? t(e.monthEnd) : '',
    year: exact || month ? '' : t(e.year),
    exactEnd: (type === 'Event' || type === 'Other') && exact ? t(e.exactEnd) : '',
    status: t(e.status), dateNote: t(e.dateNote), tentative: e.tentative === true || e.tentative === 'Yes',
    organiser: t(e.organiser), location: type === 'Event' || type === 'Podcast' ? t(e.location) : '',
    mainTheme: main, otherThemes: main ? others.join(', ') : '', subthemes: subs.join(', '),
    description: t(e.description), hook: t(e.hook), comms: t(e.comms), partners: t(e.partners), teams: list(e.teams).join(', '), notes: t(e.notes),
  };
}

/** Returns an error message, or '' when the entry is valid. */
export type TypeLists = { publicationTypes?: string[]; eventTypes?: string[] };
/** field = the id of the form field to highlight (date, status, type, subtype, location, organiser, title, mainTheme, teams). */
export type Issue = { field: string; message: string };

/** Every problem of an entry, in the order of the form (the form highlights all of them). */
export function validateEntryIssues(n: EntryFields, lists: TypeLists = {}): Issue[] {
  const pubOk = lists.publicationTypes ?? [...PUBLICATION_TYPES, ...LEGACY_PUBLICATION_TYPES];
  const evtOk = lists.eventTypes ?? EVENT_TYPES;
  const D = /^\d{4}-\d{2}-\d{2}$/, M = /^\d{4}-(0[1-9]|1[0-2])$/;
  const out: Issue[] = [];
  const add = (field: string, message: string) => { if (!out.some(i => i.field === field)) out.push({ field, message }); };
  if (!n.exact && !n.month && !n.year) add('date', 'Please give an exact date, a month or at least a year.');
  if (n.exact && !D.test(n.exact)) add('date', 'The exact date is not valid.');
  if (n.month && !M.test(n.month)) add('date', 'The month is not valid.');
  if (n.year && !/^\d{4}$/.test(n.year)) add('date', 'The year is not valid.');
  if (n.monthEnd && !n.month) add('date', 'An end month needs a start month.');
  if (n.monthEnd && !M.test(n.monthEnd)) add('date', 'The end month is not valid.');
  if (n.monthEnd && n.monthEnd < n.month) add('date', 'The end month is before the start month.');
  if (n.exactEnd && !n.exact) add('date', 'An end date needs a start date (exact date).');
  if (n.exactEnd && !D.test(n.exactEnd)) add('date', 'The end date is not valid.');
  if (n.exactEnd && n.exactEnd < n.exact) add('date', 'The end date is before the start date.');
  if (!['Confirmed', 'TBC'].includes(n.status)) add('status', 'Please choose the date status (Confirmed or TBC).');
  if (!['Publication', 'Event', 'Other', 'Podcast'].includes(n.type)) add('type', 'Please choose a type.');
  if (n.type === 'Publication' && !pubOk.includes(n.subtype)) add('subtype', 'Please choose the publication type.');
  if (n.type === 'Event' && !evtOk.includes(n.subtype)) add('subtype', 'Please choose the event type.');
  if ((n.type === 'Event' || n.type === 'Podcast') && !n.location) add('location', 'Please give the location' + (n.type === 'Podcast' ? ' where the podcast is recorded' : ' of the event') + ' (or "Online" / "TBC").');
  if (!ORGANISERS.includes(n.organiser)) add('organiser', 'Please choose the lead organiser.');
  if (!n.title) add('title', 'Please give a title.');
  if (n.type !== 'Other' && !THEMES[n.mainTheme]) add('mainTheme', 'Please choose a main theme.');
  else if (n.mainTheme && !THEMES[n.mainTheme]) add('mainTheme', 'The main theme is not valid.');
  if (n.type !== 'Other' && !n.teams) add('teams', 'Please choose at least one person in Team(s).');
  return out;
}
/** First error message, or '' when valid. */
export const validateEntry = (n: EntryFields, lists: TypeLists = {}): string => validateEntryIssues(n, lists)[0]?.message ?? '';

/** String form of a field, used for comparisons and for the readable "old → new" lines. */
export const toStr = (e: EntryFields, k: EditKey): string => (k === 'tentative' ? (e.tentative ? 'Yes' : '') : String(e[k] ?? ''));
export const fromStr = (k: EditKey, s: string): string | boolean => (k === 'tentative' ? s === 'Yes' : s);

/** Same value? Lists are compared without looking at the order. */
export function sameValue(k: EditKey, a: string, b: string): boolean {
  if (k === 'otherThemes' || k === 'subthemes' || k === 'teams') {
    const norm = (s: string) => s.split(', ').map(x => x.trim()).filter(Boolean).sort().join('|');
    return norm(a) === norm(b);
  }
  return a.trim() === b.trim();
}

export type Change = { k: EditKey; o: string; n: string };
export const diffEntries = (a: EntryFields, b: EntryFields): Change[] =>
  EDIT_KEYS.filter(k => !sameValue(k, toStr(a, k), toStr(b, k))).map(k => ({ k, o: toStr(a, k), n: toStr(b, k) }));

export function applyChanges(old: EntryFields, changes: Change[]): EntryFields {
  const out: Record<string, unknown> = { ...old };
  for (const c of changes) if (EDIT_KEYS.includes(c.k)) out[c.k] = fromStr(c.k, c.n);
  return out as EntryFields;
}

export const snapshot = (o: EntryFields) => EDIT_KEYS.map(k => FIELD_LABELS[k] + ': ' + toStr(o, k)).join('\n').slice(0, 8000);
