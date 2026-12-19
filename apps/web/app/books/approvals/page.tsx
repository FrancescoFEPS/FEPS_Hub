import { notFound } from 'next/navigation';
import { BOOK_LABELS, canValidate, normalizeBook, type BookRequestPayload } from '@feps/core';
import { listDecidedBookRequests, listPendingBookRequests, type BookRequestRow } from '@feps/db';
import { me } from '@feps/auth';
import { db } from '@/lib/db';
import { stamp } from '@/lib/entries';
import { decideBookForm } from '../actions';

export const dynamic = 'force-dynamic';

function Summary({ r }: { r: BookRequestRow }) {
  const p = (r.payload ?? {}) as BookRequestPayload;
  if (p.summary?.length) return <ul>{p.summary.map((l, i) => <li key={i}>{l}</li>)}</ul>;
  const f = normalizeBook((p.fields ?? {}) as Record<string, unknown>);
  return <ul>{(['type', 'authors', 'date', 'place', 'publisher', 'topic1'] as const).map(k => <li key={k}><b>{BOOK_LABELS[k]}</b>: {f[k] || '-'}</li>)}
    <li>{p.needIsbn ? 'Needs an ISBN number' : 'No ISBN number'} · {p.needKbr ? 'Needs a KBR number' : 'No KBR number'}</li></ul>;
}

export default async function BookApprovals({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const u = await me();
  if (!canValidate(u, 'books')) notFound();
  const tab = (await searchParams).tab === 'done' ? 'done' : 'pending';
  const rows = tab === 'done' ? await listDecidedBookRequests(db) : await listPendingBookRequests(db);
  return (
    <>
      <h2>Approvals</h2>
      <p className="lead">Decide on the books and changes colleagues submit. Approving a new book gives it its number, and the next free ISBN / KBR number if it needs one.</p>
      <div className="tabs">{[['pending', 'To decide'], ['done', 'Past decisions']].map(([k, l]) => <a key={k} href={`/books/approvals?tab=${k}`} className={tab === k ? 'on' : ''}>{l}</a>)}</div>
      {!rows.length && <p className="hint">{tab === 'done' ? 'No decision yet.' : 'Nothing waiting for a decision.'}</p>}
      {tab === 'pending' && rows.map(r => (
        <form key={r.id} action={decideBookForm} className="card">
          <input type="hidden" name="id" value={r.id} />
          <div><span className={`badge ${r.type}`}>{r.type}</span> <b>{r.title}</b>{r.status === 'error' && <span className="badge error"> error</span>}</div>
          <div className="meta">by {r.requestedBy} · {stamp(r.requestedAt)}</div>
          {r.status === 'error' && <div className="err">{r.result}</div>}
          <Summary r={r} />
          <input name="comment" placeholder="Comment (optional, kept with the decision)" />
          <div className="row"><button className="go" name="action" value="approve">{r.status === 'error' ? '✔ Approve again' : '✔ Approve'}</button><button className="no" name="action" value="reject">✖ Reject</button></div>
        </form>))}
      {tab === 'done' && rows.map(r => (
        <div key={r.id} className="card">
          <div><span className={`badge ${r.type}`}>{r.type}</span> <span className={`badge ${r.status}`}>{r.status}</span> <b>{r.title}</b></div>
          <div className="meta">by {r.requestedBy} · decided by {r.decidedBy} · {stamp(r.decidedAt)}{r.comment ? ` · “${r.comment}”` : ''}</div>
          {r.result && <div className="meta">{r.result}</div>}
        </div>))}
    </>
  );
}
