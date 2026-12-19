import { notFound } from 'next/navigation';
import { canValidate } from '@feps/core';
import { listAllHistory } from '@feps/db';
import { me } from '@feps/auth';
import { db } from '@/lib/db';
import { stamp } from '@/lib/entries';
import { HistoryTable } from '@/components/HistoryTable';

export const dynamic = 'force-dynamic';

export default async function History() {
  const u = await me();
  if (!canValidate(u, 'calendar')) notFound();
  const rows = await listAllHistory(db);
  return (<><h2>History of changes</h2><p className="lead">Every creation, change and deletion in the calendar, with who asked and who validated.</p>
    <HistoryTable rows={rows.map(h => ({ id: h.id, at: stamp(h.at), who: h.who, ref: '', title: h.entryTitle, action: h.action, field: h.field, oldValue: h.oldValue, newValue: h.newValue }))} /></>);
}
