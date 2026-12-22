import { notFound } from 'next/navigation';
import { computeExpected } from '@feps/core';
import { listCountedItems, listEntries } from '@feps/db';
import { me } from '@feps/auth';
import { db } from '@/lib/db';
import { ExpectedView } from '@/components/ExpectedView';
import { todayBrussels } from '@/lib/scan';

export const dynamic = 'force-dynamic';

export default async function ExpectedPage() {
  const u = await me();
  if (!u.admin) notFound();
  const [entries, pubs, events] = await Promise.all([listEntries(db), listCountedItems(db, 'publication'), listCountedItems(db, 'event')]);
  const today = todayBrussels(), year = +today.slice(0, 4);
  return (<><h2>Expected</h2><p className="lead">Publications and events still announced in the Master Calendar until 31 December {year}.</p>
    <ExpectedView pubs={computeExpected('publications', entries, today, year, pubs.map(r => r.title))} events={computeExpected('events', entries, today, year, events.map(r => r.title))} /></>);
}
