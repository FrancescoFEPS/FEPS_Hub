'use server';
import { revalidatePath } from 'next/cache';
import { THEMES, canValidate, diffEntries, normalizeEntry, pickFields, validateEntryIssues, type Issue } from '@feps/core';
import { addOption, addPerson, createRequest, decideRequest, deleteOption, getEntry, getOption, renameOption, setHighlight, setOptionActive, setPersonActive, typeLists, updatePerson, type OptionKind } from '@feps/db';
import { me, setUserRoles } from '@feps/auth';
import { db } from '@/lib/db';

export type Result = { ok: boolean; message?: string; error?: string; issues?: Issue[] };
const fail = (e: unknown): Result => ({ ok: false, error: e instanceof Error ? e.message : String(e) });

/** New entry (entryId empty) or proposed change: both become a pending request for the comms team. */
export async function saveEntry(raw: Record<string, unknown>, entryId?: number): Promise<Result> {
  try {
    const u = await me();
    const n = normalizeEntry(raw);
    const issues = validateEntryIssues(n, await typeLists(db));
    if (issues.length) return { ok: false, error: issues[0].message, issues };
    const base = { requestedBy: u.name, requestedByEmail: u.email };
    if (!entryId) {
      await createRequest(db, { ...base, type: 'New', title: n.title, payload: n });
      return { ok: true, message: 'Submitted.' };
    }
    const old = await getEntry(db, entryId);
    if (!old) return { ok: false, error: 'This entry no longer exists.' };
    const changes = diffEntries(pickFields(old), n);
    if (!changes.length) return { ok: true, message: 'No changes to submit.' };
    await createRequest(db, { ...base, type: 'Edit', entryId, title: old.title, payload: { changes } });
    revalidatePath('/approvals');
    return { ok: true, message: `Submitted (${changes.length} field${changes.length > 1 ? 's' : ''} changed).` };
  } catch (e) { return fail(e); }
}

export async function requestDelete(entryId: number, reason: string): Promise<Result> {
  try {
    const u = await me();
    const old = await getEntry(db, entryId);
    if (!old) return { ok: false, error: 'This entry no longer exists.' };
    await createRequest(db, { type: 'Delete', entryId, title: old.title, payload: { reason: reason.trim() }, requestedBy: u.name, requestedByEmail: u.email });
    return { ok: true, message: 'Submitted.' };
  } catch (e) { return fail(e); }
}

/** Approvals form: one server action per button, so nothing depends on the value of the clicked button. Admins only. */
async function decideCommon(f: FormData, approve: boolean) {
  const u = await me();
  if (!canValidate(u, 'calendar')) throw new Error('Not allowed.');
  await decideRequest(db, Number(f.get('id')), approve, u.name, { highlight: approve && f.get('star') === 'on', comment: String(f.get('comment') ?? '').trim() });
  revalidatePath('/'); revalidatePath('/approvals');
}
export async function approveForm(f: FormData) { await decideCommon(f, true); }
export async function rejectForm(f: FormData) { await decideCommon(f, false); }

export async function toggleStar(entryId: number, on: boolean): Promise<Result> {
  try {
    const u = await me();
    if (!canValidate(u, 'calendar')) return { ok: false, error: 'Not allowed.' };
    await setHighlight(db, entryId, on, u.name);
    revalidatePath('/'); revalidatePath('/approvals');
    return { ok: true };
  } catch (e) { return fail(e); }
}

export async function addPersonForm(f: FormData) {
  const u = await me();
  if (!canValidate(u, 'calendar')) throw new Error('Not allowed.');
  const name = String(f.get('name') ?? '').trim();
  if (name) await addPerson(db, { name, initials: String(f.get('initials') ?? '').trim(), role: String(f.get('role') ?? '').trim(), email: String(f.get('email') ?? '').trim(), teams: f.getAll('team').map(String).join(', '), portfolios: f.getAll('portfolio').map(String).join(', ') });
  revalidatePath('/people');
}
export async function setActiveForm(f: FormData) {
  const u = await me();
  if (!canValidate(u, 'calendar')) throw new Error('Not allowed.');
  await setPersonActive(db, Number(f.get('id')), f.get('active') === '1');
  revalidatePath('/people');
}

const OPTION_KINDS = ['publication_type', 'event_type', 'team', 'partner', 'book_type', 'book_publisher', 'book_printed', 'stats_language', 'subtheme'];
const moduleOf = (kind: string) => (kind.startsWith('book_') ? 'books' : 'calendar') as 'books' | 'calendar';
/** The lists of the Statistics section are for admins only; the others follow the validator rights of their module. */
const canEditList = (u: Parameters<typeof canValidate>[0], kind: string) => (kind.startsWith('stats_') ? u.admin : canValidate(u, moduleOf(kind)));
export async function addOptionForm(f: FormData) {
  const u = await me();
  const kind = String(f.get('kind')) as OptionKind, value = String(f.get('value') ?? '').trim();
  if (!OPTION_KINDS.includes(kind) || !canEditList(u, kind)) throw new Error('Not allowed.');
  if (value) await addOption(db, kind, value);
  revalidatePath('/lists'); revalidatePath('/books/lists'); revalidatePath('/stats/lists');
}
export async function setOptionActiveForm(f: FormData) {
  const u = await me();
  if (!canEditList(u, String(f.get('kind') ?? ''))) throw new Error('Not allowed.');
  await setOptionActive(db, Number(f.get('id')), f.get('active') === '1');
  revalidatePath('/lists'); revalidatePath('/books/lists'); revalidatePath('/stats/lists');
}


/** Admins give roles here instead of editing Clerk by hand. Returns a result so the page can show what happened. */
export async function setRolesAction(userId: string, role: string, modules: string[], stats = false): Promise<Result> {
  try {
    const u = await me();
    if (!u.admin) return { ok: false, error: 'Admins only.' };
    if (userId === u.id) return { ok: false, error: 'You cannot change your own role (you could lock yourself out).' };
    if (!['member', 'editor', 'admin'].includes(role)) return { ok: false, error: 'Unknown role.' };
    const mods = modules.filter(m => m === 'calendar' || m === 'books');
    if (role === 'editor' && !mods.length) return { ok: false, error: 'Tick at least one module for an Editor.' };
    await setUserRoles(userId, role as 'member' | 'editor' | 'admin', mods, stats === true);
    revalidatePath('/users');
    return { ok: true };
  } catch (e) { return fail(e); }
}

// ---- editable lists: rename (carried over to existing entries), deactivate, delete
async function optionGuard(id: number) {
  const u = await me();
  const row = await getOption(db, id);
  if (!row) throw new Error('This value no longer exists.');
  if (!canEditList(u, row.kind)) throw new Error('Not allowed.');
  return row;
}
export async function renameOptionAction(id: number, value: string): Promise<Result> {
  try { await optionGuard(id); await renameOption(db, id, value); revalidatePath('/lists'); revalidatePath('/books/lists'); revalidatePath('/stats/lists'); return { ok: true }; } catch (e) { return fail(e); }
}
export async function toggleOptionAction(id: number, on: boolean): Promise<Result> {
  try { await optionGuard(id); await setOptionActive(db, id, on); revalidatePath('/lists'); revalidatePath('/books/lists'); revalidatePath('/stats/lists'); return { ok: true }; } catch (e) { return fail(e); }
}
export async function deleteOptionAction(id: number): Promise<Result> {
  try { await optionGuard(id); await deleteOption(db, id); revalidatePath('/lists'); revalidatePath('/books/lists'); revalidatePath('/stats/lists'); return { ok: true }; } catch (e) { return fail(e); }
}

// ---- people
export type PersonData = { name: string; initials: string; role: string; email: string; teams: string[]; portfolios: string[] };
export async function updatePersonAction(id: number, d: PersonData): Promise<Result> {
  try {
    const u = await me();
    if (!canValidate(u, 'calendar')) return { ok: false, error: 'Not allowed.' };
    await updatePerson(db, id, { ...d, teams: d.teams.join(', '), portfolios: d.portfolios.join(', ') });
    revalidatePath('/people');
    return { ok: true };
  } catch (e) { return fail(e); }
}
export async function setPersonActiveAction(id: number, on: boolean): Promise<Result> {
  try {
    const u = await me();
    if (!canValidate(u, 'calendar')) return { ok: false, error: 'Not allowed.' };
    await setPersonActive(db, id, on);
    revalidatePath('/people');
    return { ok: true };
  } catch (e) { return fail(e); }
}

export async function addSubthemeForm(f: FormData) {
  const u = await me();
  if (!canValidate(u, 'calendar')) throw new Error('Not allowed.');
  const theme = String(f.get('theme') ?? ''), name = String(f.get('name') ?? '').trim();
  if (THEMES[theme] && name && !/[,›]/.test(name)) await addOption(db, 'subtheme', `${theme} › ${name}`);
  revalidatePath('/lists'); revalidatePath('/new');
}
