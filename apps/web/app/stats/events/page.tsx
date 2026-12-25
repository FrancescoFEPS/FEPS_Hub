import { notFound } from 'next/navigation';
import { buildDeck, computeExpected, computeStats } from '@feps/core';
import { listCountedItems, listEntries } from '@feps/db';
import { me } from '@feps/auth';
import { db } from '@/lib/db';
import { StatsView } from '@/components/StatsView';
import { longDate, todayBrussels } from '@/lib/scan';
import { PptButton } from '@/components/PptButton';

export const dynamic = 'force-dynamic';

export default async function EventStats() {
  const u = await me();
  if (!u.admin) notFound();
  const [rows, entries] = await Promise.all([listCountedItems(db, 'event'), listEntries(db)]);
  const today = todayBrussels(), expected = computeExpected('events', entries, today, +today.slice(0, 4), rows.map(r => r.title));
  const stats = computeStats('events', rows), deck = buildDeck(stats, expected, longDate(today), +today.slice(0, 4));
  return (<><div className="pagehead"><h2>Events statistics</h2><PptButton deck={deck} fileName="FEPS-events-statistics.pptx" /></div><p className="lead">Past events scanned on feps-europe.eu (date = start date). Same rules as the Google Sheet dashboard.</p><StatsView s={stats} expected={expected} /></>);
}
