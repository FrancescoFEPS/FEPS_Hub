import { notFound } from 'next/navigation';
import { buildDeck, computeExpected, computeStats } from '@feps/core';
import { listCountedItems, listEntries, listTranslations } from '@feps/db';
import { me } from '@feps/auth';
import { db } from '@/lib/db';
import { StatsView } from '@/components/StatsView';
import { longDate, todayBrussels } from '@/lib/scan';
import { PptButton } from '@/components/PptButton';

export const dynamic = 'force-dynamic';

export default async function PublicationStats() {
  const u = await me();
  if (!u.admin) notFound();
  const [rows, trans, entries] = await Promise.all([listCountedItems(db, 'publication'), listTranslations(db), listEntries(db)]);
  const today = todayBrussels(), expected = computeExpected('publications', entries, today, +today.slice(0, 4), rows.map(r => r.title));
  const stats = computeStats('publications', rows, trans), deck = buildDeck(stats, expected, longDate(today), +today.slice(0, 4));
  return (<><div className="pagehead"><h2>Publications statistics</h2><PptButton deck={deck} fileName="FEPS-publications-statistics.pptx" /></div><p className="lead">From the pages scanned on feps-europe.eu and the translations typed by hand. Same rules as the Google Sheet dashboard.</p><StatsView s={stats} expected={expected} /></>);
}
