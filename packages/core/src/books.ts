// Books register (legal deposit): pure rules, shared by every app. No framework, no database.
import type { Issue } from './entry';
export type BookFields = {
  type: string; title: string; authors: string; date: string; place: string; publisher: string;
  topic1: string; topic2: string; link: string; printed: string; notes: string;
};
export type BookKey = keyof BookFields;
export const BOOK_KEYS: BookKey[] = ['type', 'title', 'authors', 'date', 'place', 'publisher', 'topic1', 'topic2', 'link', 'printed', 'notes'];
export const BOOK_LABELS: Record<BookKey, string> = {
  type: 'Type', title: 'Title', authors: 'Author/s', date: 'Expected date', place: 'Place', publisher: 'Publisher',
  topic1: 'Topic 1', topic2: 'Topic 2', link: 'Link', printed: 'Printed', notes: 'Notes',
};
export const emptyBook = (): BookFields => ({ type: '', title: '', authors: '', date: '', place: '', publisher: '', topic1: '', topic2: '', link: '', printed: '', notes: '' });
export const pickBook = (o: BookFields): BookFields => Object.fromEntries(BOOK_KEYS.map(k => [k, o[k]])) as BookFields;

export type BookLists = { types: string[]; publishers: string[]; printed: string[] };
// Defaults used the first time; afterwards an admin edits them in the Lists tab of the Books module.
export const BOOK_DEFAULTS: BookLists = {
  types: ['Book', 'Policy Study', 'Policy Brief', 'Policy Recommendations', 'Other'],
  publishers: ['FEPS', 'DIETZ', 'LPP', "L'Aube", 'Palgrave', 'Social Europe', 'Other'],
  printed: ['Yes', 'No', "Don't know yet"],
};
export const BOOK_HEADERS = ['No.', 'Type', 'Title', 'Author/s or editor/s', 'Date', 'Place', 'Publisher', 'Legal deposit (KBR)', 'ISBN', 'Topic 1', 'Topic 2', 'Link', 'Printed', 'Notes', 'Year'];

export const isIsbn = (x: string) => /^97[89][\d\- ]{9,}$/.test(String(x).trim());
export const isKbr = (x: string) => /^D\/\d{4}\//.test(String(x).trim());

const t = (v: unknown) => String(v == null ? '' : v).trim();
export function normalizeBook(e: Record<string, unknown>): BookFields {
  const names = (x: unknown) => t(x).replace(/\s*[\n;/]+\s*/g, ', ').replace(/,(\s*,)+/g, ','); // several authors: one comma between them
  return {
    type: t(e.type), title: t(e.title).replace(/\s*\n+\s*/g, ' - '), authors: names(e.authors), date: t(e.date), place: t(e.place),
    publisher: t(e.publisher), topic1: t(e.topic1), topic2: t(e.topic2), link: t(e.link), printed: t(e.printed), notes: t(e.notes),
  };
}

/** Every problem of a book, in the order of the form (field = id of the form field to highlight). */
export function validateBookIssues(f: BookFields, L: BookLists): Issue[] {
  const out: Issue[] = [];
  const add = (field: string, message: string) => { if (!out.some(i => i.field === field)) out.push({ field, message }); };
  if (!L.types.includes(f.type)) add('type', 'Please choose the type of publication.');
  if (f.printed && !L.printed.includes(f.printed)) add('printed', `Printed: please choose one of: ${L.printed.join(', ')} (or leave it empty).`);
  if (!f.title) add('title', 'Please give the title.');
  if (!f.authors) add('authors', 'Please give the author(s) or editor(s).');
  if (!f.date) add('date', 'Please give an expected date (exact date or text such as "TBC", "mid 2026").');
  if (!f.place) add('place', 'Please give the place of publication.');
  if (!f.publisher) add('publisher', 'Please give the publisher.');
  if (!f.topic1) add('topic1', 'Please give Topic 1.');
  if (f.link && !/^https?:\/\//i.test(f.link)) add('link', 'The link must start with http:// or https://');
  return out;
}
/** First error message, or '' when valid. */
export const validateBook = (f: BookFields, L: BookLists): string => validateBookIssues(f, L)[0]?.message ?? '';

export type BookRequestPayload = { fields?: BookFields; needIsbn?: boolean; needKbr?: boolean; summary?: string[]; reason?: string };
const cut = (s: string) => { s = t(s); return !s ? '(empty)' : s.length > 120 ? s.slice(0, 120) + '…' : s; };

/** Readable "old → new" lines for a proposed change (also says what happens to the ISBN / KBR numbers). */
export function bookSummary(old: BookFields & { isbn: string; deposit: string }, f: BookFields, needIsbn: boolean, needKbr: boolean): string[] {
  const out = BOOK_KEYS.filter(k => t(old[k]) !== f[k]).map(k => `${BOOK_LABELS[k]}: ${cut(old[k])} → ${cut(f[k])}`);
  const hasI = isIsbn(old.isbn), hasK = isKbr(old.deposit);
  if (hasI !== needIsbn) out.push(`ISBN needed: ${hasI ? 'Yes' : 'No'} → ${needIsbn ? 'Yes' : 'No'}${needIsbn ? ' (gets the next free one)' : ` (${old.isbn} goes back to the free numbers)`}`);
  if (hasK !== needKbr) out.push(`KBR number needed: ${hasK ? 'Yes' : 'No'} → ${needKbr ? 'Yes' : 'No'}${needKbr ? ' (gets the next free one)' : ` (${old.deposit} goes back to the free numbers)`}`);
  return out;
}
