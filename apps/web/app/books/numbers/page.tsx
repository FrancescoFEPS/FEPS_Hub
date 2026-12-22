import Link from 'next/link';
import { notFound } from 'next/navigation';
import { canValidate } from '@feps/core';
import { listNumbers, purgeOldKbr } from '@feps/db';
import { me } from '@feps/auth';
import { db } from '@/lib/db';
import { AddNumbers } from '@/components/AddNumbers';
import { NumberRow } from '@/components/NumberRow';

export const dynamic = 'force-dynamic';

const KINDS = [['isbn', 'ISBN numbers', '978-2-930000-00-0'], ['kbr', 'KBR numbers (legal deposit)', 'D/2026/15396./75']] as const;

export default async function Numbers({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const u = await me();
  if (!canValidate(u, 'books')) notFound();
  await purgeOldKbr(db); // free KBR numbers of a past year (D/2027/… in 2028) are deleted
  const all = await listNumbers(db);
  const sp = await searchParams;
  const cur = KINDS.find(k => k[0] === sp.kind) ?? KINDS[0];
  const rows = all.filter(r => r.kind === cur[0]);
  return (
    <>
      <h2>ISBN / KBR numbers</h2>
      <p className="lead">The free numbers. A new book that needs one gets the first free number when you approve it. A KBR number must start with the year of the book (D/2026/…). Numbers go back to “free” when an entry no longer needs them or is cancelled. Free KBR numbers of a past year are deleted automatically on 1 January (D/2027/… disappear in 2028).</p>
      <div className="tabs">{KINDS.map(([k, l]) => { const n = all.filter(r => r.kind === k && !r.used).length; return <Link key={k} href={`/books/numbers?kind=${k}`} className={cur[0] === k ? 'on' : ''}>{l}<span className="count n">{n} free</span></Link>; })}</div>
      <h3>Add {cur[1].toLowerCase()}</h3>
      <AddNumbers kind={cur[0]} example={cur[2]} />
      <h3>{cur[1]} · {rows.filter(r => !r.used).length} free, {rows.filter(r => r.used).length} used</h3>
      <div className="rows">{rows.map(r => <NumberRow key={r.id} id={r.id} number={r.number} used={r.used} usedBy={r.usedBy} />)}
        {!rows.length && <div className="rowline hint">Nothing yet.</div>}</div>
    </>
  );
}
