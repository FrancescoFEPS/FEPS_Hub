import { notFound } from 'next/navigation';
import { computeExpected, computeStats } from '@feps/core';
import { listCountedItems, listEntries, listTranslations } from '@feps/db';
import { me } from '@feps/auth';
import { db } from '@/lib/db';
import { StatsView } from '@/components/StatsView';
import { todayBrussels } from '@/lib/scan';

export const dynamic = 'force-dynamic';

export default async function PublicationStats({ searchParams }: { searchParams: Promise<{ year?: string }> }) {
  const u = await me();
  if (!u.admin) notFound();
  const y = (await searchParams).year, pieYear = y && /^\d{4}$/.test(y) ? y : 'all';
  const [rows, trans, entries] = await Promise.all([listCountedItems(db, 'publication'), listTranslations(db), listEntries(db)]);
  const today = todayBrussels(), expected = computeExpected('publications', entries, today, +today.slice(0, 4), rows.map(r => r.title));
  return (<><h2>Publications statistics</h2><p className="lead">From the pages scanned on feps-europe.eu and the translations typed by hand. Same rules as the Google Sheet dashboard.</p><StatsView s={computeStats('publications', rows, trans)} expected={expected} pieYear={pieYear} basePath="/stats/publications" /></>);
}
