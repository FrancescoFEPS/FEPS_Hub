import { and, asc, desc, eq, inArray, isNull, like, sql } from 'drizzle-orm';
import {
  BOOK_DEFAULTS, THEMES, EVENT_TYPES, LEGACY_PUBLICATION_TYPES, PUBLICATION_TYPES, EDIT_KEYS, FIELD_LABELS, applyChanges, normalizeEntry, pickFields, sameValue, snapshot, toStr, validateEntry,
  type Change, type EntryFields, type NewRequest,
} from '@feps/core';
import type { Db } from './client';
import { books, entries, history, options, people, requests, statsTranslations } from './schema';

export type EntryRow = typeof entries.$inferSelect;
export type RequestRow = typeof requests.$inferSelect;

export const listEntries = (db: Db) => db.select().from(entries).where(isNull(entries.deletedAt)).orderBy(asc(entries.exact), asc(entries.month));
export async function getEntry(db: Db, id: number) {
  const [r] = await db.select().from(entries).where(and(eq(entries.id, id), isNull(entries.deletedAt)));
  return r ?? null;
}
export const listHistory = (db: Db, entryId: number) => db.select().from(history).where(eq(history.entryId, entryId)).orderBy(desc(history.at)).limit(100);
export const listAllHistory = (db: Db, limit = 300) => db.select().from(history).orderBy(desc(history.at), desc(history.id)).limit(limit);
export const listPending = (db: Db) => db.select().from(requests).where(eq(requests.status, 'pending')).orderBy(desc(requests.requestedAt));
export const listDecided = (db: Db, limit = 30) => db.select().from(requests).where(inArray(requests.status, ['approved', 'rejected', 'error'])).orderBy(desc(requests.decidedAt)).limit(limit);
export const pendingForEntry = (db: Db, entryId: number) => db.select().from(requests).where(and(eq(requests.entryId, entryId), eq(requests.status, 'pending')));
export const createRequest = (db: Db, r: NewRequest) => db.insert(requests).values(r);

export const listPeople = (db: Db, activeOnly = false) =>
  (activeOnly ? db.select().from(people).where(eq(people.active, true)) : db.select().from(people)).orderBy(asc(people.name));
export const addPerson = (db: Db, p: { name: string; initials?: string; role?: string; email?: string; teams?: string; portfolios?: string }) =>
  db.insert(people).values({ name: p.name, initials: p.initials ?? '', role: p.role ?? '', email: p.email ?? '', teams: p.teams ?? '', portfolios: p.portfolios ?? '' }).onConflictDoNothing();
/** Edits a person. A new name is carried over to the entries that already list the old one. */
export async function updatePerson(db: Db, id: number, d: { name: string; initials: string; role: string; email: string; teams: string; portfolios: string }) {
  const name = d.name.trim();
  if (!name) throw new Error('The name cannot be empty.');
  const [old] = await db.select().from(people).where(eq(people.id, id));
  if (!old) throw new Error('This person no longer exists.');
  if (name !== old.name) {
    const dup = await db.select().from(people).where(eq(people.name, name));
    if (dup.length) throw new Error('Someone with this name already exists.');
  }
  await db.update(people).set({ name, initials: d.initials.trim(), role: d.role.trim(), email: d.email.trim(), teams: d.teams, portfolios: d.portfolios }).where(eq(people.id, id));
  if (name !== old.name) {
    const rows = await db.select({ id: entries.id, teams: entries.teams }).from(entries).where(like(entries.teams, `%${old.name}%`));
    for (const r of rows) if (r.teams.split(', ').includes(old.name)) await db.update(entries).set({ teams: replaceIn(r.teams, old.name, name) }).where(eq(entries.id, r.id));
  }
}
export const setPersonGroups = (db: Db, id: number, teams: string, portfolios: string) => db.update(people).set({ teams, portfolios }).where(eq(people.id, id));
export const setPersonActive = (db: Db, id: number, active: boolean) => db.update(people).set({ active }).where(eq(people.id, id));

/** Gold star, decided by the comms team only. */
export async function setHighlight(db: Db, id: number, on: boolean, by: string) {
  const old = await getEntry(db, id);
  if (!old || old.highlight === on) return;
  await db.update(entries).set({ highlight: on }).where(eq(entries.id, id));
  await db.insert(history).values({ who: by, entryId: id, entryTitle: old.title, action: 'Edited', field: 'Highlight', oldValue: old.highlight ? 'Yes' : '(empty)', newValue: on ? 'Yes' : '(empty)' });
}

export type OptionKind = 'publication_type' | 'event_type' | 'team' | 'partner' | 'book_type' | 'book_publisher' | 'book_printed' | 'stats_language' | 'subtheme';
const DEFAULT_OPTIONS: Record<OptionKind, { value: string; active: boolean }[]> = {
  publication_type: [...PUBLICATION_TYPES.map(value => ({ value, active: true })), ...LEGACY_PUBLICATION_TYPES.map(value => ({ value, active: false }))],
  event_type: EVENT_TYPES.map(value => ({ value, active: true })),
  team: ['Comms', 'Events'].map(value => ({ value, active: true })),
  partner: [], // filled by Lists, and by approved entries
  subtheme: Object.entries(THEMES).flatMap(([t, subs]) => subs.map(s => ({ value: `${t} › ${s}`, active: true }))),
  book_type: BOOK_DEFAULTS.types.map(value => ({ value, active: true })),
  book_publisher: BOOK_DEFAULTS.publishers.map(value => ({ value, active: true })),
  book_printed: BOOK_DEFAULTS.printed.map(value => ({ value, active: true })),
  stats_language: ['English', 'French', 'German', 'Spanish', 'Italian', 'Portuguese', 'Dutch', 'Polish', 'Romanian', 'Greek', 'Swedish', 'Czech', 'Bulgarian', 'Hungarian', 'Ukrainian', 'Arabic'].map(value => ({ value, active: true })),
};
/** Reads the lists; a list that has no value yet is filled with its defaults. */
export async function listOptions(db: Db) {
  let rows = await db.select().from(options).orderBy(asc(options.id));
  const missing = (Object.keys(DEFAULT_OPTIONS) as OptionKind[]).filter(k => !rows.some(r => r.kind === k));
  const seed = missing.flatMap(kind => DEFAULT_OPTIONS[kind].map(d => ({ kind, ...d })));
  if (seed.length) {
    await db.insert(options).values(seed).onConflictDoNothing();
    rows = await db.select().from(options).orderBy(asc(options.id));
  }
  return rows;
}
/** all = every value that is valid (active or not); active = what the form offers. */
export async function typeLists(db: Db) {
  const rows = await listOptions(db);
  const pick = (kind: OptionKind, activeOnly: boolean) => rows.filter(r => r.kind === kind && (!activeOnly || r.active)).map(r => r.value);
  return {
    publicationTypes: pick('publication_type', false), eventTypes: pick('event_type', false),
    active: { publication: pick('publication_type', true), event: pick('event_type', true), team: pick('team', true), partner: pick('partner', true) },
  };
}
export const addOption = (db: Db, kind: OptionKind, value: string) => db.insert(options).values({ kind, value }).onConflictDoNothing();
export async function getOption(db: Db, id: number) {
  const [r] = await db.select().from(options).where(eq(options.id, id));
  return r ?? null;
}
const replaceIn = (list: string, from: string, to: string) => list.split(', ').map(x => (x === from ? to : x)).join(', ');
/** Renames a value everywhere it is already used (entries, books, people). */
export async function renameOption(db: Db, id: number, value: string) {
  const v = value.trim();
  if (!v) throw new Error('The value cannot be empty.');
  const row = await getOption(db, id);
  if (!row || row.value === v) return;
  const dup = await db.select().from(options).where(and(eq(options.kind, row.kind), eq(options.value, v)));
  if (dup.length) throw new Error('This value already exists in the list.');
  await db.update(options).set({ value: v }).where(eq(options.id, id));
  const old = row.value;
  switch (row.kind) {
    case 'publication_type': await db.update(entries).set({ subtype: v }).where(and(eq(entries.type, 'Publication'), eq(entries.subtype, old))); break;
    case 'event_type': await db.update(entries).set({ subtype: v }).where(and(eq(entries.type, 'Event'), eq(entries.subtype, old))); break;
    case 'book_type': await db.update(books).set({ type: v }).where(eq(books.type, old)); break;
    case 'book_publisher': await db.update(books).set({ publisher: v }).where(eq(books.publisher, old)); break;
    case 'book_printed': await db.update(books).set({ printed: v }).where(eq(books.printed, old)); break;
    case 'stats_language': await db.update(statsTranslations).set({ language: v }).where(eq(statsTranslations.language, old)); break;
    case 'team': {
      const rows = await db.select({ id: people.id, teams: people.teams }).from(people).where(like(people.teams, `%${old}%`));
      for (const r of rows) if (r.teams.split(', ').includes(old)) await db.update(people).set({ teams: replaceIn(r.teams, old, v) }).where(eq(people.id, r.id));
      break;
    }
    case 'partner': {
      const rows = await db.select({ id: entries.id, partners: entries.partners }).from(entries).where(like(entries.partners, `%${old}%`));
      for (const r of rows) if (r.partners.split(', ').includes(old)) await db.update(entries).set({ partners: replaceIn(r.partners, old, v) }).where(eq(entries.id, r.id));
      break;
    }
  }
}
/** Deleting a value does not touch entries that already use it (they keep the text). */
export const deleteOption = (db: Db, id: number) => db.delete(options).where(eq(options.id, id));
export const setOptionActive = (db: Db, id: number, active: boolean) => db.update(options).set({ active }).where(eq(options.id, id));

/** Sub-themes of each portfolio, as edited in Lists. */
export async function subthemeMap(db: Db): Promise<Record<string, string[]>> {
  const rows = (await listOptions(db)).filter(r => r.kind === 'subtheme' && r.active);
  return Object.fromEntries(Object.keys(THEMES).map(t => [t, rows.filter(r => r.value.startsWith(t + ' › ')).map(r => r.value.slice(t.length + 3))]));
}
/** A partner typed for the first time joins the list once the entry is approved. */
async function keepPartners(db: Db, partners: string) {
  const known = new Set((await listOptions(db)).filter(r => r.kind === 'partner').map(r => r.value.toLowerCase()));
  for (const p of partners.split(', ').map(x => x.trim()).filter(Boolean)) if (!known.has(p.toLowerCase())) { known.add(p.toLowerCase()); await addOption(db, 'partner', p); }
}

const cut = (s: string) => (s.length > 2000 ? s.slice(0, 2000) + '…' : s);

/** Applies an approved request to the calendar. Returns a short result text, or throws. */
async function applyRequest(db: Db, r: RequestRow, by: string, highlight: boolean): Promise<string> {
  const who = `${r.requestedBy} (validated by ${by})`;
  if (r.type === 'New') {
    const n = normalizeEntry((r.payload ?? {}) as Record<string, unknown>);
    const err = validateEntry(n, await typeLists(db));
    if (err) throw new Error(`The entry is not valid (${err}).`);
    const [row] = await db.insert(entries).values({ ...n, highlight, createdBy: r.requestedBy ?? '' }).returning({ id: entries.id });
    await db.insert(history).values({ who, entryId: row.id, entryTitle: n.title, action: 'Created' });
    if (highlight) await db.insert(history).values({ who, entryId: row.id, entryTitle: n.title, action: 'Edited', field: 'Highlight', oldValue: '(empty)', newValue: 'Yes' });
    await keepPartners(db, n.partners);
    return 'Entry added to the calendar.' + (highlight ? ' ⭐ Highlighted.' : '');
  }
  if (r.entryId == null) throw new Error('This request has no entry.');
  const old = await getEntry(db, r.entryId);
  if (!old) throw new Error('This entry no longer exists.');

  if (r.type === 'Delete') {
    await db.update(entries).set({ deletedAt: new Date() }).where(eq(entries.id, old.id));
    await db.insert(history).values({ who, entryId: old.id, entryTitle: old.title, action: 'Deleted', field: 'Entry', oldValue: snapshot(pickFields(old)) });
    return 'Entry deleted (kept in the database).';
  }
  if (r.type !== 'Edit') throw new Error('Unknown request type.');
  const changes = (((r.payload ?? {}) as { changes?: Change[] }).changes ?? []).filter(c => EDIT_KEYS.includes(c.k));
  if (!changes.length) throw new Error('No change found in this request.');
  const oldF = pickFields(old);
  const merged = applyChanges(oldF, changes);
  const err = validateEntry(merged, await typeLists(db));
  if (err) throw new Error(`The result would not be valid (${err}).`);
  const eff = changes.filter(c => !sameValue(c.k, toStr(oldF, c.k), c.n));
  const stale = changes.filter(c => !sameValue(c.k, toStr(oldF, c.k), c.o)).map(c => FIELD_LABELS[c.k]);
  const star = highlight && !old.highlight;
  if (eff.length || star) {
    const set: Record<string, unknown> = {};
    for (const c of eff) set[c.k] = merged[c.k];
    if (star) set.highlight = true;
    if (eff.length) Object.assign(set, { modifiedAt: new Date(), modifiedBy: r.requestedBy ?? '', editCount: sql`${entries.editCount} + 1` });
    await db.update(entries).set(set).where(eq(entries.id, old.id));
    const rows = eff.map(c => ({ who, entryId: old.id, entryTitle: merged.title, action: 'Edited', field: FIELD_LABELS[c.k], oldValue: cut(toStr(oldF, c.k)), newValue: cut(c.n) }));
    if (star) rows.push({ who, entryId: old.id, entryTitle: merged.title, action: 'Edited', field: 'Highlight', oldValue: '(empty)', newValue: 'Yes' });
    await db.insert(history).values(rows);
  }
  if (eff.some(c => c.k === 'partners')) await keepPartners(db, merged.partners);
  return (eff.length ? `Applied (${eff.length} field${eff.length > 1 ? 's' : ''}).` : star ? 'Gold star added.' : 'Nothing to apply (already up to date).') +
    (stale.length ? ` Note: these fields had changed since the request and were overwritten: ${stale.join(', ')}.` : '');
}

/** Approve (applies the change) or reject. Authorisation is the caller's job: check the admin role before calling. */
export async function decideRequest(db: Db, id: number, approve: boolean, by: string, opt: { highlight?: boolean; comment?: string } = {}) {
  const [r] = await db.select().from(requests).where(eq(requests.id, id));
  if (!r || r.status !== 'pending') return;
  let status = approve ? 'approved' : 'rejected', result = '';
  if (approve) {
    try { result = await applyRequest(db, r, by, !!opt.highlight); } catch (e) { status = 'error'; result = e instanceof Error ? e.message : String(e); }
  }
  await db.update(requests).set({ status, result, comment: opt.comment ?? r.comment ?? '', decidedBy: by, decidedAt: new Date() }).where(eq(requests.id, id));
  return { status, result, requestedByEmail: r.requestedByEmail, title: r.title };
}
