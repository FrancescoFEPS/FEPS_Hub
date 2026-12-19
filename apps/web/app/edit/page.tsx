import { listEntries } from '@feps/db';
import { me } from '@feps/auth';
import { db } from '@/lib/db';
import { toCal } from '@/lib/entries';
import { EditList } from '@/components/EditList';

export const dynamic = 'force-dynamic';

export default async function EditIndex() {
  await me();
  return (<><h2>Edit an entry</h2><EditList entries={(await listEntries(db)).map(toCal)} /></>);
}
