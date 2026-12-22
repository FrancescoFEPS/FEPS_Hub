'use server';
import { revalidatePath } from 'next/cache';
import { canValidate, bookSummary, isIsbn, isKbr, normalizeBook, validateBookIssues, type Issue } from '@feps/core';
import { addNumbers, bookLists, createBookRequest, decideBookRequest, deleteNumber, getBook } from '@feps/db';
import { me } from '@feps/auth';
import { db } from '@/lib/db';
import type { Result } from '../actions';

const fail = (e: unknown): Result => ({ ok: false, error: e instanceof Error ? e.message : String(e) });

/** New book (no bookId) or proposed change to the complete entry: a pending request for the validators. */
export async function saveBook(raw: Record<string, unknown>, ni: string, nk: string, bookId?: number): Promise<Result> {
  try {
    const u = await me();
    const f = normalizeBook(raw);
    const issues: Issue[] = validateBookIssues(f, (await bookLists(db)).all);
    if (!['Yes', 'No'].includes(ni)) issues.push({ field: 'ni', message: 'Please answer: do you need an ISBN number (Yes or No)?' });
    if (!['Yes', 'No'].includes(nk)) issues.push({ field: 'nk', message: 'Please answer: do you need a KBR number (Yes or No)?' });
    if (issues.length) return { ok: false, error: issues[0].message, issues };
    const needIsbn = ni === 'Yes', needKbr = nk === 'Yes';
    const base = { requestedBy: u.name, requestedByEmail: u.email };
    if (!bookId) {
      await createBookRequest(db, { ...base, type: 'New', title: f.title, payload: { fields: f, needIsbn, needKbr } });
      return { ok: true, message: 'Submitted.' };
    }
    const old = await getBook(db, bookId);
    if (!old) return { ok: false, error: 'This book no longer exists in the register.' };
    const summary = bookSummary(old, f, needIsbn, needKbr);
    if (!summary.length) return { ok: true, message: 'No changes to submit.' };
    await createBookRequest(db, { ...base, type: 'Edit', bookId, title: old.title, payload: { fields: f, needIsbn, needKbr, summary } });
    revalidatePath('/books/approvals');
    return { ok: true, message: 'Submitted.' };
  } catch (e) { return fail(e); }
}

export async function requestCancel(bookId: number, reason: string): Promise<Result> {
  try {
    const u = await me();
    const old = await getBook(db, bookId);
    if (!old) return { ok: false, error: 'This book no longer exists in the register.' };
    const back = [isIsbn(old.isbn) ? 'ISBN ' + old.isbn : '', isKbr(old.deposit) ? 'KBR ' + old.deposit : ''].filter(Boolean);
    const summary = [`CANCEL this entry (${old.year}/${old.seq}, ${old.type})`, ...(back.length ? ['Given back to the free numbers: ' + back.join(', ')] : []), ...(reason.trim() ? ['Reason: ' + reason.trim()] : [])];
    await createBookRequest(db, { type: 'Cancel', bookId, title: old.title, payload: { reason: reason.trim(), summary }, requestedBy: u.name, requestedByEmail: u.email });
    return { ok: true, message: 'Submitted.' };
  } catch (e) { return fail(e); }
}

async function decideBookCommon(f: FormData, approve: boolean) {
  const u = await me();
  if (!canValidate(u, 'books')) throw new Error('Not allowed.');
  await decideBookRequest(db, Number(f.get('id')), approve, u.name, String(f.get('comment') ?? '').trim());
  revalidatePath('/books'); revalidatePath('/books/approvals'); revalidatePath('/books/numbers');
}
export async function approveBookForm(f: FormData) { await decideBookCommon(f, true); }
export async function rejectBookForm(f: FormData) { await decideBookCommon(f, false); }

export async function addNumbersAction(_prev: { message: string } | null, f: FormData): Promise<{ message: string }> {
  const u = await me();
  if (!canValidate(u, 'books')) return { message: 'Not allowed.' };
  const kind = String(f.get('kind')) === 'kbr' ? 'kbr' : 'isbn';
  const lines = String(f.get('numbers') ?? '').split(/[\n;]+/).map(x => x.trim()).filter(Boolean);
  const added = await addNumbers(db, kind, lines);
  revalidatePath('/books/numbers');
  const skipped = lines.length - added;
  return { message: `${added} number${added === 1 ? '' : 's'} added.${skipped ? ` ${skipped} skipped (already in the list${kind === 'kbr' ? ', or not like D/2026/15396./75' : ''}).` : ''}` };
}

export async function deleteNumberAction(id: number): Promise<Result> {
  try {
    const u = await me();
    if (!canValidate(u, 'books')) return { ok: false, error: 'Not allowed.' };
    await deleteNumber(db, id);
    revalidatePath('/books/numbers');
    return { ok: true };
  } catch (e) { return fail(e); }
}
