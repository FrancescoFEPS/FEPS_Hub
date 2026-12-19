import { notFound } from 'next/navigation';
import { FIELD_LABELS, dateInfo, normalizeEntry, type Change } from '@feps/core';
import { listDecided, listPending, type RequestRow } from '@feps/db';
import { me } from '@feps/auth';
import { db } from '@/lib/db';
import { stamp } from '@/lib/entries';
import { decideForm } from '../actions';

export const dynamic = 'force-dynamic';
const cut = (s: string, n = 150) => (!s ? '(empty)' : s.length > n ? s.slice(0, n) + '…' : s);

function Summary({ r }: { r: RequestRow }) {
  const p = (r.payload ?? {}) as Record<string, unknown>;
  if (r.type === 'Edit') return <ul>{((p.changes ?? []) as Change[]).map(c => <li key={c.k}><b>{FIELD_LABELS[c.k]}</b>: {cut(c.o)} → {cut(c.n)}</li>)}</ul>;
  if (r.type === 'Delete') return <div>Delete this entry.{p.reason ? <> Reason: {cut(String(p.reason), 300)}</> : null}</div>;
  const n = normalizeEntry(p);
  return <ul>
    <li><b>Date</b>: {dateInfo(n).label}</li><li><b>Type</b>: {n.type}{n.subtype ? ' – ' + n.subtype : ''}</li>
    <li><b>Main theme</b>: {n.mainTheme || '-'}</li><li><b>Team(s)</b>: {n.teams || '-'}</li>
    {n.tentative && <li>❓ Not confirmed yet</li>}{n.description && <li><b>Description</b>: {cut(n.description)}</li>}</ul>;
}

export default async function Inbox() {
  const u = await me();
  if (!u.admin) notFound();
  const [pending, done] = await Promise.all([listPending(db), listDecided(db)]);
  return (
    <>
      <h2>Requests to validate ({pending.length})</h2>
      {!pending.length && <p>Nothing waiting.</p>}
      {pending.map(r => (
        <form key={r.id} action={decideForm} className="card">
          <input type="hidden" name="id" value={r.id} />
          <div><span className={`badge ${r.type}`}>{r.type}</span> <b>{r.title}</b></div>
          <div className="meta">by {r.requestedBy} · {stamp(r.requestedAt)}</div>
          <Summary r={r} />
          <input name="comment" placeholder="Comment (optional, kept with the decision)" />
          <div className="row">
            <button className="go" name="action" value="approve">✔ Approve</button>
            {r.type !== 'Delete' && <button name="action" value="approve_star">✔ Approve + ⭐</button>}
            <button className="no" name="action" value="reject">✖ Reject</button>
          </div>
        </form>))}
      <h2>Recent decisions</h2>
      {done.map(r => (
        <div key={r.id} className="card">
          <div><span className={`badge ${r.status}`}>{r.status}</span> {r.type} · <b>{r.title}</b></div>
          <div className="meta">by {r.requestedBy} · decided by {r.decidedBy} · {stamp(r.decidedAt)}{r.comment ? ` · “${r.comment}”` : ''}</div>
          {r.result && <div className="meta">{r.result}</div>}
        </div>))}
    </>
  );
}
