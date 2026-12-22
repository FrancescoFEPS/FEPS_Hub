import { notFound } from 'next/navigation';
import { isIsbn, isKbr, pickBook } from '@feps/core';
import { bookLists, getBook, listBookHistory } from '@feps/db';
import { me } from '@feps/auth';
import { db } from '@/lib/db';
import { stamp } from '@/lib/entries';
import { BookForm } from '@/components/BookForm';
import { BookCancel } from '@/components/BookCancel';

export const dynamic = 'force-dynamic';

export default async function EditBook({ params }: { params: Promise<{ id: string }> }) {
  await me();
  const id = Number((await params).id);
  const b = Number.isInteger(id) ? await getBook(db, id) : null;
  if (!b) notFound();
  const [{ active }, hist] = await Promise.all([bookLists(db), listBookHistory(db, id)]);
  return (
    <>
      <div className="pagehead"><h2>Editing: {b.title}</h2><BookCancel bookId={b.id} /></div>
      <div className="card">
        <div className="meta">Register {b.year} · no. {b.seq}{b.deposit ? ` · KBR ${b.deposit}` : ''}{b.isbn ? ` · ISBN ${b.isbn}` : ''}</div>
        {hist.length > 0 && <details open><summary>History of changes ({hist.length})</summary><ul>{hist.map(h => (
          <li key={h.id}>{stamp(h.at)} — {h.who} — {h.action === 'Created' ? `created the entry${h.newValue ? ' (' + h.newValue + ')' : ''}` : h.action === 'Cancelled' ? 'cancelled the entry' : `${h.field}: “${h.oldValue || '(empty)'}” → “${h.newValue || '(empty)'}”`}</li>))}</ul></details>}
      </div>
      <BookForm lists={active} initial={pickBook(b)} bookId={b.id} hasIsbn={isIsbn(b.isbn)} hasKbr={isKbr(b.deposit)} />
    </>
  );
}
