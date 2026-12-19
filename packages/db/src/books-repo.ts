import { and, asc, desc, eq, inArray, isNotNull, isNull, sql } from 'drizzle-orm';
import { BOOK_KEYS, BOOK_LABELS, isIsbn, isKbr, normalizeBook, pickBook, validateBook, type BookLists, type BookRequestPayload } from '@feps/core';
import type { Db } from './client';
import { listOptions } from './repo';
import { bookHistory, bookNumbers, bookRequests, books } from './schema';

export type BookRow = typeof books.$inferSelect;
export type BookRequestRow = typeof bookRequests.$inferSelect;
type NumKind = 'isbn' | 'kbr';

/** all = every valid value (active or not); active = what the form offers. */
export async function bookLists(db: Db): Promise<{ all: BookLists; active: BookLists }> {
  const rows = await listOptions(db);
  const pick = (kind: string, activeOnly: boolean) => rows.filter(r => r.kind === kind && (!activeOnly || r.active)).map(r => r.value);
  const mk = (a: boolean): BookLists => ({ types: pick('book_type', a), publishers: pick('book_publisher', a), printed: pick('book_printed', a) });
  return { all: mk(false), active: mk(true) };
}

export const listBooks = (db: Db) => db.select().from(books).where(isNull(books.cancelledAt)).orderBy(desc(books.year), desc(books.seq));
export const listCancelledBooks = (db: Db) => db.select().from(books).where(isNotNull(books.cancelledAt)).orderBy(desc(books.cancelledAt));
export async function getBook(db: Db, id: number) {
  const [r] = await db.select().from(books).where(and(eq(books.id, id), isNull(books.cancelledAt)));
  return r ?? null;
}
export const createBookRequest = (db: Db, r: { type: 'New' | 'Edit' | 'Cancel'; bookId?: number; title: string; payload: BookRequestPayload; requestedBy: string; requestedByEmail: string }) =>
  db.insert(bookRequests).values(r);
export const listPendingBookRequests = (db: Db) => db.select().from(bookRequests).where(inArray(bookRequests.status, ['pending', 'error'])).orderBy(desc(bookRequests.requestedAt));
export const listDecidedBookRequests = (db: Db, limit = 30) =>
  db.select().from(bookRequests).where(inArray(bookRequests.status, ['approved', 'rejected'])).orderBy(desc(bookRequests.decidedAt)).limit(limit);

export const listBookHistory = (db: Db, bookId: number) => db.select().from(bookHistory).where(eq(bookHistory.bookId, bookId)).orderBy(desc(bookHistory.at), desc(bookHistory.id)).limit(100);
export const listAllBookHistory = (db: Db, limit = 300) => db.select().from(bookHistory).orderBy(desc(bookHistory.at), desc(bookHistory.id)).limit(limit);
const cutv = (s: string) => (s.length > 2000 ? s.slice(0, 2000) + '…' : s);

export const listNumbers = (db: Db) => db.select().from(bookNumbers).orderBy(asc(bookNumbers.id));
/** Adds numbers to a pool; returns how many were new. Anything that is not a valid KBR number is ignored for the KBR pool. */
export async function addNumbers(db: Db, kind: NumKind, nums: string[]) {
  const clean = [...new Set(nums.map(n => n.trim()).filter(n => n && (kind === 'kbr' ? isKbr(n) : true)))];
  if (!clean.length) return 0;
  const res = await db.insert(bookNumbers).values(clean.map(number => ({ kind, number }))).onConflictDoNothing().returning({ id: bookNumbers.id });
  return res.length;
}

/** Only a free number can be deleted (a used one is recorded against a book). */
export const deleteNumber = (db: Db, id: number) => db.delete(bookNumbers).where(and(eq(bookNumbers.id, id), eq(bookNumbers.used, false)));
/** Free KBR numbers of a past year (D/2027/… once 2028 starts) are useless: deleted. Used ones stay as a record. */
export async function purgeOldKbr(db: Db) {
  await db.delete(bookNumbers).where(sql`${bookNumbers.kind} = 'kbr' AND NOT ${bookNumbers.used} AND ${bookNumbers.number} ~ '^D/[0-9]{4}/' AND substring(${bookNumbers.number} from 3 for 4) < ${currentYear()}`);
}

async function takeNumber(db: Db, kind: NumKind, label: string, year: string) {
  const rows = await db.select().from(bookNumbers).where(and(eq(bookNumbers.kind, kind), eq(bookNumbers.used, false))).orderBy(asc(bookNumbers.id));
  // a KBR number must belong to the year of the book
  const hit = rows.find(r => !year || !/^D\/\d{4}\//.test(r.number) || r.number.startsWith(`D/${year}/`));
  if (!hit) throw new Error(`No free ${label} left${year && kind === 'kbr' ? ` for ${year} (a number must start with D/${year}/, for example D/${year}/15396./75)` : ''}: add one in the Numbers tab, then approve again.`);
  return hit;
}
const useNumber = (db: Db, id: number, ref: string, title: string) => db.update(bookNumbers).set({ used: true, usedBy: `${ref} – ${title}` }).where(eq(bookNumbers.id, id));
async function releaseNumber(db: Db, kind: NumKind, num: string) {
  const n = num.trim();
  const r = await db.update(bookNumbers).set({ used: false, usedBy: '' }).where(and(eq(bookNumbers.kind, kind), eq(bookNumbers.number, n))).returning({ id: bookNumbers.id });
  if (!r.length) await db.insert(bookNumbers).values({ kind, number: n }).onConflictDoNothing(); // a number that was never in the pool is added, free
}
const currentYear = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Brussels', year: 'numeric' }).format(new Date());

async function applyBookRequest(db: Db, r: BookRequestRow, by: string): Promise<string> {
  const who = `${r.requestedBy} (validated by ${by})`;
  const p = (r.payload ?? {}) as BookRequestPayload;
  const lists = (await bookLists(db)).all;

  if (r.type === 'New') {
    const f = normalizeBook((p.fields ?? {}) as Record<string, unknown>);
    const err = validateBook(f, lists);
    if (err) throw new Error('Not valid: ' + err);
    const year = currentYear();
    const [{ max }] = await db.select({ max: sql<number>`coalesce(max(${books.seq}), 0)` }).from(books).where(eq(books.year, year)); // cancelled numbers count: never reused
    const seq = Number(max) + 1;
    const isbn = p.needIsbn ? await takeNumber(db, 'isbn', 'ISBN number', '') : null;
    const kbr = p.needKbr ? await takeNumber(db, 'kbr', 'KBR number', year) : null;
    const [row] = await db.insert(books).values({ ...f, year, seq, deposit: kbr?.number ?? '', isbn: isbn?.number ?? '', createdBy: r.requestedBy ?? '' }).returning({ id: books.id });
    await db.insert(bookHistory).values({ who, bookId: row.id, bookRef: `${year}/${seq}`, bookTitle: f.title, action: 'Created', newValue: [kbr && 'KBR ' + kbr.number, isbn && 'ISBN ' + isbn.number].filter(Boolean).join(', ') });
    if (isbn) await useNumber(db, isbn.id, `${year}/${seq}`, f.title);
    if (kbr) await useNumber(db, kbr.id, `${year}/${seq}`, f.title);
    return `Added as no. ${seq} (${year})${kbr ? ` – KBR ${kbr.number}` : ''}${isbn ? ` – ISBN ${isbn.number}` : ''}`;
  }

  if (r.bookId == null) throw new Error('This request has no book.');
  const old = await getBook(db, r.bookId);
  if (!old) throw new Error('This book no longer exists in the register.');
  const ref = `${old.year}/${old.seq}`;

  if (r.type === 'Cancel') {
    const back: string[] = [];
    if (isIsbn(old.isbn)) { await releaseNumber(db, 'isbn', old.isbn); back.push('ISBN ' + old.isbn); }
    if (isKbr(old.deposit)) { await releaseNumber(db, 'kbr', old.deposit); back.push('KBR ' + old.deposit); }
    await db.update(books).set({ cancelledAt: new Date(), cancelledBy: r.requestedBy ?? '', cancelReason: p.reason ?? '' }).where(eq(books.id, old.id));
    await db.insert(bookHistory).values({ who, bookId: old.id, bookRef: ref, bookTitle: old.title, action: 'Cancelled', field: 'Entry', newValue: p.reason ?? '' });
    return `Book ${ref} cancelled (kept in the Cancelled tab).${back.length ? ' Given back: ' + back.join(', ') + '.' : ''}`;
  }

  if (r.type !== 'Edit') throw new Error('Unknown request type.');
  const f = normalizeBook((p.fields ?? {}) as Record<string, unknown>);
  const err = validateBook(f, lists);
  if (err) throw new Error('Not valid: ' + err);
  let isbn = old.isbn, deposit = old.deposit;
  const take: { id: number }[] = [], said: string[] = [], give: [NumKind, string][] = [];
  if (p.needIsbn && !isIsbn(isbn)) { const n = await takeNumber(db, 'isbn', 'ISBN number', ''); isbn = n.number; take.push(n); said.push('ISBN ' + n.number); }
  if (!p.needIsbn && isIsbn(isbn)) { give.push(['isbn', isbn]); said.push(`ISBN ${isbn} given back`); isbn = ''; }
  const year = currentYear(); // the number belongs to the year it is requested in
  if (p.needKbr && !isKbr(deposit)) { const n = await takeNumber(db, 'kbr', 'KBR number', year); deposit = n.number; take.push(n); said.push('KBR ' + n.number); }
  if (!p.needKbr && isKbr(deposit)) { give.push(['kbr', deposit]); said.push(`KBR ${deposit} given back`); deposit = ''; }
  await db.update(books).set({ ...f, isbn, deposit }).where(eq(books.id, old.id));
  const after: Record<string, string> = { ...f, isbn, deposit }, before: Record<string, string> = { ...pickBook(old), isbn: old.isbn, deposit: old.deposit };
  const labels: Record<string, string> = { ...BOOK_LABELS, isbn: 'ISBN', deposit: 'Legal deposit (KBR)' };
  const rows = [...BOOK_KEYS, 'isbn', 'deposit'].filter(k => (before[k] ?? '').trim() !== (after[k] ?? '').trim())
    .map(k => ({ who, bookId: old.id, bookRef: ref, bookTitle: f.title, action: 'Edited', field: labels[k], oldValue: cutv(before[k] ?? ''), newValue: cutv(after[k] ?? '') }));
  if (rows.length) await db.insert(bookHistory).values(rows);
  for (const n of take) await useNumber(db, n.id, ref, f.title);
  for (const [k, n] of give) await releaseNumber(db, k, n);
  return `Book ${ref} updated.${said.length ? ' ' + said.join(', ') + '.' : ''}`;
}

/** Approve or reject. Admin check is the caller's job. A request in error can be approved again once the cause is fixed. */
export async function decideBookRequest(db: Db, id: number, approve: boolean, by: string, comment = '') {
  const [r] = await db.select().from(bookRequests).where(eq(bookRequests.id, id));
  if (!r || !['pending', 'error'].includes(r.status ?? '')) return;
  let status = approve ? 'approved' : 'rejected', result = '';
  if (approve) { try { result = await applyBookRequest(db, r, by); } catch (e) { status = 'error'; result = e instanceof Error ? e.message : String(e); } }
  await db.update(bookRequests).set({ status, result, comment: comment || r.comment || '', decidedBy: by, decidedAt: status === 'error' ? null : new Date() }).where(eq(bookRequests.id, id));
}
export { pickBook };
