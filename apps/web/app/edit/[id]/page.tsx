import { notFound } from 'next/navigation';
import { pickFields } from '@feps/core';
import { getEntry, listHistory, pendingForEntry } from '@feps/db';
import { me } from '@feps/auth';
import { db } from '@/lib/db';
import { stamp } from '@/lib/entries';
import { EntryForm } from '@/components/EntryForm';
import { DeleteRequest } from '@/components/DeleteRequest';
import { peopleForForm } from '@/lib/people';

export const dynamic = 'force-dynamic';
const short = (s: string) => (s.length > 90 ? s.slice(0, 90) + '…' : s || '(empty)');

export default async function EditEntry({ params }: { params: Promise<{ id: string }> }) {
  await me();
  const id = Number((await params).id);
  const e = Number.isInteger(id) ? await getEntry(db, id) : null;
  if (!e) notFound();
  const [{ people, hints, initials, groups, portfolios, partners, types, subthemes }, hist, pend] = await Promise.all([peopleForForm(), listHistory(db, id), pendingForEntry(db, id)]);
  return (
    <>
      <div className="pagehead"><h2>Editing: {e.title}</h2><DeleteRequest entryId={e.id} /></div>
      <div className="card">
        <div className="meta">Created {stamp(e.createdAt)} by {e.createdBy}</div>
        {e.editCount > 0 ? <div className="pen">✎ Modified {e.editCount} time{e.editCount > 1 ? 's' : ''} — last edit {stamp(e.modifiedAt)} by {e.modifiedBy}</div> : <div className="meta">Never modified since it was created.</div>}
        {pend.length > 0 && <div className="pen">⏳ {pend.length} request{pend.length > 1 ? 's' : ''} pending ({pend.map(p => `${p.type.toLowerCase()} by ${p.requestedBy}, ${stamp(p.requestedAt)}`).join(' · ')})</div>}
        {hist.length > 0 && <details open><summary>History of changes ({hist.length})</summary><ul>{hist.map(h => (
          <li key={h.id}>{stamp(h.at)} — {h.who} — {h.action === 'Created' ? 'created the entry' : `${h.field}: “${short(h.oldValue)}” → “${short(h.newValue)}”`}</li>))}</ul></details>}
      </div>
      <EntryForm subthemes={subthemes} people={people} hints={hints} initials={initials} groups={groups} portfolios={portfolios} partners={partners} pubTypes={types.active.publication} eventTypes={types.active.event} initial={pickFields(e)} entryId={e.id} />
    </>
  );
}
