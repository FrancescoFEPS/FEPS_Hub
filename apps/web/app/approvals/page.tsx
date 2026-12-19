import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FIELD_LABELS, dateInfo, normalizeEntry, type Change } from '@feps/core';
import { listDecided, listEntries, listPending, type RequestRow } from '@feps/db';
import { canValidate } from '@feps/core';
import { me } from '@feps/auth';
import { db } from '@/lib/db';
import { stamp } from '@/lib/entries';
import { StarList } from '@/components/StarList';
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

export default async function Approvals({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const u = await me();
  if (!canValidate(u, 'calendar')) notFound();
  const tab = (await searchParams).tab === 'stars' ? 'stars' : (await searchParams).tab === 'done' ? 'done' : 'pending';
  const [pending, done, entries] = await Promise.all([listPending(db), tab === 'done' ? listDecided(db) : Promise.resolve([]), tab === 'stars' ? listEntries(db) : Promise.resolve([])]);
  const tabs = [['pending', 'To decide'], ['stars', 'Gold star'], ['done', 'Past decisions']];
  return (
    <>
      <h2>Approvals</h2>
      <p className="lead">Decide on what colleagues submit, and manage the ⭐ highlight, including for entries that are already in the calendar. Only the comms team sees this page.</p>
      <div className="tabs">{tabs.map(([k, l]) => <Link key={k} href={`/approvals?tab=${k}`} className={tab === k ? 'on' : ''}>{l}{k === 'pending' && pending.length ? <span className="count">{pending.length}</span> : null}</Link>)}</div>

      {tab === 'pending' && <>
        {!pending.length && <p className="hint">Nothing waiting for a decision.</p>}
        {pending.map(r => (
          <form key={r.id} action={decideForm} className="card">
            <input type="hidden" name="id" value={r.id} />
            <div><span className={`badge ${r.type}`}>{r.type}</span> <b>{r.title}</b></div>
            <div className="meta">by {r.requestedBy} · {stamp(r.requestedAt)}</div>
            <Summary r={r} />
            <input name="comment" placeholder="Comment (optional, kept with the decision)" />
            <div className="row">
              <button className="go" name="action" value="approve">✔ Approve</button>
              <button className="no" name="action" value="reject">✖ Reject</button>
              {r.type !== 'Delete' && <label className="inline staropt"><input type="checkbox" name="star" /> ⭐ Highlight when approved</label>}
            </div>
          </form>))}
      </>}

      {tab === 'stars' && <StarList rows={entries.map(e => ({ id: e.id, title: e.title, type: e.type, mainTheme: e.mainTheme, highlight: e.highlight, label: dateInfo(e).label }))} />}

      {tab === 'done' && done.map(r => (
        <div key={r.id} className="card">
          <div><span className={`badge ${r.type}`}>{r.type}</span> <span className={`badge ${r.status}`}>{r.status}</span> <b>{r.title}</b></div>
          <div className="meta">by {r.requestedBy} · decided by {r.decidedBy} · {stamp(r.decidedAt)}{r.comment ? ` · “${r.comment}”` : ''}</div>
          {r.result && <div className="meta">{r.result}</div>}
        </div>))}
    </>
  );
}
