import { notFound } from 'next/navigation';
import { me } from '@feps/auth';

export const dynamic = 'force-dynamic';

/** Statistics: admins, plus colleagues given read access (every other page has its own admin guard). The data is updated once a day (custom-worker.ts). */
export default async function StatsLayout({ children }: { children: React.ReactNode }) {
  const u = await me();
  if (!u.stats) notFound();
  return <>{children}</>;
}
