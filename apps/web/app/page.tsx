import { listEntries } from '@feps/db';
import { me } from '@feps/auth';
import { db } from '@/lib/db';
import { toCal } from '@/lib/entries';
import { Calendar } from '@/components/Calendar';

export const dynamic = 'force-dynamic';

export default async function Home() {
  await me();
  const rows = await listEntries(db);
  return (<><h2>Master Calendar</h2><Calendar entries={rows.map(toCal)} /></>);
}
