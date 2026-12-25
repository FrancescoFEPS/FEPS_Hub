'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { discoverAction, requeueAction, scanBatchAction, scanUrlAction, type StatsResult } from '@/app/stats/actions';

const KINDS = [['publication', 'Publications'], ['event', 'Past events']] as const;

/** Scan of feps-europe.eu: 1) find the pages, 2) scan them by batch (repeat until nothing is waiting), or one address. */
export function ScanPanel({ counts, replaced }: { counts: { kind: string; status: string; n: number }[]; replaced: Record<string, number> }) {
  const [msg, setMsg] = useState<StatsResult | null>(null), [url, setUrl] = useState('');
  const [pending, start] = useTransition();
  const router = useRouter();
  const n = (kind: string, status: string) => counts.find(c => c.kind === kind && c.status === status)?.n ?? 0;
  const run = (fn: () => Promise<StatsResult>) => start(async () => { try { setMsg(await fn()); } catch { setMsg({ ok: false, message: 'The server did not answer (it may be restarting). Try again in a moment.' }); } router.refresh(); });
  return (
    <div className="f">
      {msg && <div className={msg.ok ? 'ok' : 'err'} role="status">{msg.message}{msg.log && <details><summary>Details</summary><ul>{msg.log.map((l, i) => <li key={i}>{l}</li>)}</ul></details>}</div>}
      {KINDS.map(([k, label]) => (
        <div key={k} className="card">
          <b>{label}</b>
          <div className="meta">{n(k, 'ok') + n(k, 'manual') + n(k, 'edited') - (replaced[k] ?? 0)} in the statistics{n(k, 'manual') || n(k, 'edited') ? ` (${n(k, 'manual')} typed by hand, ${n(k, 'edited')} corrected)` : ''} · {n(k, 'pending')} waiting · {n(k, 'upcoming')} upcoming (left out) · {n(k, 'old')} before 2022 (left out) · {n(k, 'error')} in error{replaced[k] ? ` · ${replaced[k]} page(s) replaced by their sub-entries` : ''}</div>
          <div className="row" style={{ flex: 'none' }}>
            <button type="button" disabled={pending} onClick={() => run(() => discoverAction(k))}>1. Find the pages</button>
            <button className="go" type="button" disabled={pending || !n(k, 'pending')} onClick={() => run(() => scanBatchAction(k))}>{pending ? 'Working…' : '2. Scan next batch'}</button>
            <button type="button" disabled={pending || !n(k, 'error')} onClick={() => run(() => requeueAction(k, 'errors'))}>Try the errors again</button>
            <button className="no" type="button" disabled={pending} onClick={() => { if (window.confirm(`Read every ${label.toLowerCase()} page again? Notes are kept.`)) run(() => requeueAction(k, 'all')); }}>Scan everything again</button>
          </div>
        </div>))}
      <label>One address <span className="hint">(https://feps-europe.eu/publication/… or /event/…)</span>
        <div className="row" style={{ flex: 'none' }}><input value={url} onChange={e => setUrl(e.target.value)} placeholder="https://feps-europe.eu/publication/…" />
          <button type="button" disabled={pending || !url.trim()} onClick={() => run(async () => { const r = await scanUrlAction(url); if (r.ok) setUrl(''); return r; })}>Scan this page</button></div></label>
    </div>
  );
}
