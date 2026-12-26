import { notFound } from 'next/navigation';
import { locationGroup, pageKey, subCounts, type ItemKind } from '@feps/core';
import { listAllItems, subthemeMap } from '@feps/db';
import { me } from '@feps/auth';
import { db } from '@/lib/db';
import { ItemsTable, type RelLink } from './ItemsTable';
import { SheetCompare } from './SheetCompare';

const cards = (s: string): RelLink[] => s.split('\n').filter(Boolean).map(l => { const [title, url] = l.split('\t'); return { title: title || '', url: url || '' }; }).filter(c => c.url);

/** The complete list of one kind of scan (publications or events), to filter and correct. Admins only. */
export async function ItemsPage({ kind }: { kind: ItemKind }) {
  const u = await me();
  if (!u.admin) notFound();
  const rows = (await listAllItems(db)).filter(r => r.kind === kind);
  const ev = kind === 'event', subs = subCounts(rows);
  return (
    <>
      <h2>{ev ? 'Event scans' : 'Publication scans'}</h2>
      <p className="lead">Every {ev ? 'event' : 'publication'} page read on feps-europe.eu, and what you typed by hand. Filter the list, then click a title to correct it: a corrected row is kept as you left it (a new scan does not overwrite it).</p>
      <ItemsTable subthemes={await subthemeMap(db)} kind={kind} rows={rows.map(r => ({ id: r.id, kind: r.kind, status: r.status, title: r.title, subtitle: r.subtitle, link: r.link, date: r.date, endDate: r.endDate, mainTheme: r.mainTheme, otherThemes: r.otherThemes,
        type: r.type, location: r.location, locationGroup: r.location ? locationGroup(r.location) || r.locationGroup : r.locationGroup, people: r.people, network: r.network, notes: r.notes,
        relEvents: cards(r.relatedEvents), relPubs: cards(r.relatedPublications), error: r.error,
        replacedBy: r.status === 'manual' ? 0 : subs[pageKey(r.link)] ?? 0 }))} />
      <SheetCompare kind={kind} rows={rows.map(r => ({ link: r.link, status: r.status, title: r.title, date: r.date }))} />
    </>
  );
}
