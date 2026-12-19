import { notFound } from 'next/navigation';
import { canValidate } from '@feps/core';
import { listNumbers, purgeOldKbr } from '@feps/db';
import { me } from '@feps/auth';
import { db } from '@/lib/db';
import { AddNumbers } from '@/components/AddNumbers';
import { NumberRow } from '@/components/NumberRow';

export const dynamic = 'force-dynamic';

export default async function Numbers() {
  const u = await me();
  if (!canValidate(u, 'books')) notFound();
  await purgeOldKbr(db); // free KBR numbers of a past year (D/2027/… in 2028) are deleted
  const all = await listNumbers(db);
  return (
    <>
      <h2>ISBN / KBR numbers</h2>
      <p className="lead">The free numbers. A new book that needs one gets the first free number when you approve it. A KBR number must start with the year of the book (D/2026/…). Numbers go back to “free” when an entry no longer needs them or is cancelled. Free KBR numbers of a past year are deleted automatically on 1 January (D/2027/… disappear in 2028).</p>
      {([['isbn', 'ISBN numbers', '978-2-930000-00-0'], ['kbr', 'KBR numbers (legal deposit)', 'D/2026/15396./75']] as const).map(([kind, label, ex]) => {
        const rows = all.filter(r => r.kind === kind);
        return (
          <section key={kind} className="block">
            <h3>{label} · {rows.filter(r => !r.used).length} free, {rows.filter(r => r.used).length} used</h3>
            <div className="rows">{rows.map(r => <NumberRow key={r.id} id={r.id} number={r.number} used={r.used} usedBy={r.usedBy} />)}</div>
            <AddNumbers kind={kind} example={ex} />
          </section>);
      })}
    </>
  );
}
