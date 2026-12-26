import { and, asc, desc, eq, inArray, lt, notInArray, sql } from 'drizzle-orm';
import type { ItemKind, ScanResult } from '@feps/core';
import type { Db } from './client';
import { statsItems, statsTranslations } from './schema';

export type StatsItemRow = typeof statsItems.$inferSelect;
export type StatsTranslationRow = typeof statsTranslations.$inferSelect;

/** Rows per kind and status, for the scan panel. */
export const statsCounts = (db: Db) =>
  db.select({ kind: statsItems.kind, status: statsItems.status, n: sql<number>`count(*)::int` }).from(statsItems).groupBy(statsItems.kind, statsItems.status);

/** Adds the addresses that are not known yet (status pending). Returns how many were new. */
export async function addPendingLinks(db: Db, kind: ItemKind, links: string[]) {
  let added = 0;
  for (let i = 0; i < links.length; i += 300) {
    const res = await db.insert(statsItems).values(links.slice(i, i + 300).map(link => ({ kind, link }))).onConflictDoNothing().returning({ id: statsItems.id });
    added += res.length;
  }
  return added;
}
/** An event that was not over at the last scan is read again once it is over. */
export const requeueFinishedEvents = (db: Db, today: string) =>
  db.update(statsItems).set({ status: 'pending' }).where(and(eq(statsItems.kind, 'event'), eq(statsItems.status, 'upcoming'), lt(statsItems.endDate, today)));
/** Everything of a kind is read again (notes typed by hand are kept). */
export const requeueKind = (db: Db, kind: ItemKind) => db.update(statsItems).set({ status: 'pending' }).where(and(eq(statsItems.kind, kind), notInArray(statsItems.status, ['manual', 'old', 'edited'])));
export const nextPending = (db: Db, kind: ItemKind, limit: number) =>
  db.select({ id: statsItems.id, link: statsItems.link }).from(statsItems).where(and(eq(statsItems.kind, kind), eq(statsItems.status, 'pending'))).orderBy(asc(statsItems.id)).limit(limit);
export const saveScan = (db: Db, id: number, r: ScanResult, status: 'ok' | 'upcoming' | 'old') =>
  db.update(statsItems).set({
    title: r.title, subtitle: r.subtitle, date: r.date, endDate: r.endDate, mainTheme: r.mainTheme, otherThemes: r.otherThemes, type: r.type,
    location: r.location, locationGroup: r.locationGroup, people: r.people, network: r.network, relatedEvents: r.relatedEvents, relatedPublications: r.relatedPublications,
    status, error: '', scannedAt: new Date(),
  }).where(eq(statsItems.id, id));
export const markScanError = (db: Db, id: number, error: string) => db.update(statsItems).set({ status: 'error', error: error.slice(0, 300), scannedAt: new Date() }).where(eq(statsItems.id, id));
/** Errors are tried again at the next batch. */
export const requeueErrors = (db: Db, kind: ItemKind) => db.update(statsItems).set({ status: 'pending' }).where(and(eq(statsItems.kind, kind), eq(statsItems.status, 'error')));

export const listCountedItems = (db: Db, kind: ItemKind) => db.select().from(statsItems).where(and(eq(statsItems.kind, kind), inArray(statsItems.status, ['ok', 'manual', 'edited']))).orderBy(desc(statsItems.date));
export const listItemsByStatus = (db: Db, statuses: string[], limit = 100) => db.select().from(statsItems).where(inArray(statsItems.status, statuses)).orderBy(desc(statsItems.scannedAt)).limit(limit);
export const listRecentScans = (db: Db, limit = 30) => db.select().from(statsItems).where(notInArray(statsItems.status, ['pending', 'upcoming'])).orderBy(desc(statsItems.scannedAt)).limit(limit);

export const listTranslations = (db: Db) => db.select().from(statsTranslations).orderBy(desc(statsTranslations.date), desc(statsTranslations.id));
export const addTranslation = (db: Db, r: { title: string; language: string; link: string; date: string; originalTitle: string; originalLink: string; notes: string; createdBy: string }) =>
  db.insert(statsTranslations).values(r);
export const deleteTranslation = (db: Db, id: number) => db.delete(statsTranslations).where(eq(statsTranslations.id, id));
/** Queues one address (new, or read again) and returns its row id. */
export async function queueLink(db: Db, kind: ItemKind, link: string) {
  await db.insert(statsItems).values({ kind, link }).onConflictDoUpdate({ target: statsItems.link, set: { status: 'pending' } });
  const [r] = await db.select({ id: statsItems.id }).from(statsItems).where(eq(statsItems.link, link));
  return r.id;
}

export async function countPending(db: Db, kind: ItemKind) {
  const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(statsItems).where(and(eq(statsItems.kind, kind), eq(statsItems.status, 'pending')));
  return r?.n ?? 0;
}

// ---- items typed by hand (a page can hold several documents): status 'manual', never touched by a scan
export type ManualItem = Pick<ScanResult, 'kind' | 'title' | 'date' | 'endDate' | 'mainTheme' | 'otherThemes' | 'type' | 'location' | 'locationGroup' | 'people' | 'network'> & { link: string; notes: string };
export const addManualItem = (db: Db, r: ManualItem) => db.insert(statsItems).values({ ...r, status: 'manual', scannedAt: new Date() }).onConflictDoNothing().returning({ id: statsItems.id });
export const setManualType = (db: Db, id: number, type: string) => db.update(statsItems).set({ type }).where(and(eq(statsItems.id, id), eq(statsItems.status, 'manual')));
export const listManualItems = (db: Db) => db.select().from(statsItems).where(eq(statsItems.status, 'manual')).orderBy(desc(statsItems.date), desc(statsItems.id));
export const deleteManualItem = (db: Db, id: number) => db.delete(statsItems).where(and(eq(statsItems.id, id), eq(statsItems.status, 'manual')));

// ---- the complete list of the scans, and the corrections typed by hand
export const listAllItems = (db: Db) => db.select().from(statsItems).orderBy(desc(statsItems.date), desc(statsItems.id));
export async function getStatsItem(db: Db, id: number) {
  const [r] = await db.select().from(statsItems).where(eq(statsItems.id, id));
  return r ?? null;
}
export type ItemEdit = Pick<StatsItemRow, 'title' | 'subtitle' | 'date' | 'endDate' | 'mainTheme' | 'otherThemes' | 'type' | 'location' | 'locationGroup' | 'people' | 'network' | 'notes'>;
export const updateStatsItem = (db: Db, id: number, r: ItemEdit, status: string) => db.update(statsItems).set({ ...r, status, error: '' }).where(eq(statsItems.id, id));
