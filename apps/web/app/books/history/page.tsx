import { notFound } from 'next/navigation';
import { canValidate } from '@feps/core';
import { listAllBookHistory } from '@feps/db';
import { me } from '@feps/auth';
import { db } from '@/lib/db';
import { stamp } from '@/lib/entries';
import { HistoryTable } from '@/components/HistoryTable';

export const dynamic = 'force-dynamic';

export default async function BookHistory() {
  const u = await me();
  if (!canValidate(u, 'books')) notFound();
  const rows = await listAllBookHistory(db);
  return (<><h2>History of changes</h2><p className="lead">Every new book, change and cancellation in the register, with who asked and who validated.</p>
    <HistoryTable rows={rows.map(h => ({ id: h.id, at: stamp(h.at), who: h.who, ref: h.bookRef, title: h.bookTitle, action: h.action, field: h.field, oldValue: h.oldValue, newValue: h.newValue }))} /></>);
}
