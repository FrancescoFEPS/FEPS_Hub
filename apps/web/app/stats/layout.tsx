import { notFound } from 'next/navigation';
import { statsCounts } from '@feps/db';
import { me } from '@feps/auth';
import { db } from '@/lib/db';
import { AutoScan } from '@/components/AutoScan';

export const dynamic = 'force-dynamic';

/** Statistics: admins, plus colleagues given read access (every other page has its own admin guard). Only an admin's visit updates the data. */
export default async function StatsLayout({ children }: { children: React.ReactNode }) {
  const u = await me();
  if (!u.stats) notFound();
  if (!u.admin) return <>{children}</>;
  const counts = await statsCounts(db);
  const has = (kind: string) => counts.some(c => c.kind === kind && c.n > 0);
  return <><AutoScan hasItems={{ publication: has('publication'), event: has('event') }} />{children}</>;
}
