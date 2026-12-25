import { scanStatus, type ItemKind } from '@feps/core';
import { addPendingLinks, markScanError, nextPending, requeueFinishedEvents, saveScan, type Db } from '@feps/db';
import { discover, scanPage, todayBrussels } from './scan';

// One run has a limited number of requests: a few pages of each kind. What is left is read the next day (or with the Scan buttons).
const PAGES_PER_KIND = 5;

/** The daily update of the statistics: look for new pages, read the events that are now over and the pages waiting. */
export async function dailyScan(db: Db) {
  const today = todayBrussels();
  for (const kind of ['publication', 'event'] as ItemKind[]) {
    try {
      const found = await discover(kind);
      const added = found.urls.length ? await addPendingLinks(db, kind, found.urls) : 0;
      if (kind === 'event') await requeueFinishedEvents(db, today);
      const items = await nextPending(db, kind, PAGES_PER_KIND);
      let errors = 0;
      for (const it of items) {
        try { const r = await scanPage(kind, it.link); await saveScan(db, it.id, r, scanStatus(kind, r, today)); }
        catch (e) { errors++; await markScanError(db, it.id, e instanceof Error ? e.message : String(e)); }
      }
      console.log(`daily scan ${kind}: ${found.urls.length} found, ${added} new, ${items.length} read, ${errors} error(s)`);
    } catch (e) { console.error(`daily scan ${kind} failed:`, e instanceof Error ? e.message : e); }
  }
}
