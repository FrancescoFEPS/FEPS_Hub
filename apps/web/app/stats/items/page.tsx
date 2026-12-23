import { notFound } from 'next/navigation';
import { listAllItems } from '@feps/db';
import { me } from '@feps/auth';
import { db } from '@/lib/db';
import { ItemsTable } from '@/components/ItemsTable';

export const dynamic = 'force-dynamic';
const lines = (s: string) => (s ? s.split('\n').filter(Boolean).length : 0);

export default async function Items() {
  const u = await me();
  if (!u.admin) notFound();
  const rows = await listAllItems(db);
  return (
    <>
      <h2>All scans</h2>
      <p className="lead">Everything the scan read on feps-europe.eu, and what you typed by hand. Filter the list, then click a title to correct it: a corrected row is kept as you left it (a new scan does not overwrite it).</p>
      <ItemsTable rows={rows.map(r => ({ id: r.id, kind: r.kind, status: r.status, title: r.title, subtitle: r.subtitle, link: r.link, date: r.date, endDate: r.endDate, mainTheme: r.mainTheme, otherThemes: r.otherThemes,
        type: r.type, location: r.location, locationGroup: r.locationGroup, people: r.people, network: r.network, notes: r.notes, relEvents: lines(r.relatedEvents), relPubs: lines(r.relatedPublications), error: r.error }))} />
    </>
  );
}
