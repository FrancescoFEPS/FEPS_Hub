import { notFound } from 'next/navigation';
import { computeExpected, computeStats } from '@feps/core';
import { listCountedItems, listEntries } from '@feps/db';
import { me } from '@feps/auth';
import { db } from '@/lib/db';
import { StatsView } from '@/components/StatsView';
import { todayBrussels } from '@/lib/scan';

export const dynamic = 'force-dynamic';

export default async function EventStats({ searchParams }: { searchParams: Promise<{ year?: string }> }) {
  const u = await me();
  if (!u.admin) notFound();
  const y = (await searchParams).year, pieYear = y && /^\d{4}$/.test(y) ? y : 'all';
  const [rows, entries] = await Promise.all([listCountedItems(db, 'event'), listEntries(db)]);
  const today = todayBrussels(), expected = computeExpected('events', entries, today, +today.slice(0, 4), rows.map(r => r.title));
  return (<><h2>Events statistics</h2><p className="lead">Past events scanned on feps-europe.eu (date = start date). Same rules as the Google Sheet dashboard.</p><StatsView s={computeStats('events', rows)} expected={expected} pieYear={pieYear} basePath="/stats/events" /></>);
}
