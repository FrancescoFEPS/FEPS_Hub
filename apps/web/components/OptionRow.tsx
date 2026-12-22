'use client';
import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { deleteOptionAction, renameOptionAction, toggleOptionAction, type Result } from '@/app/actions';

/** One value of an editable list: rename it (carried over to existing entries), deactivate it, or delete it. */
export function OptionRow({ id, value, active }: { id: number; value: string; active: boolean }) {
  const [v, setV] = useState(value), [err, setErr] = useState('');
  const [pending, start] = useTransition();
  const router = useRouter();
  useEffect(() => setV(value), [value]);
  const run = (fn: () => Promise<Result>) => start(async () => { const r = await fn(); setErr(r.ok ? '' : r.error ?? 'Error'); if (r.ok) router.refresh(); });
  const changed = v.trim() !== value;
  return (
    <div className="rowline optrow" style={{ opacity: active ? 1 : 0.6 }}>
      <input value={v} onChange={e => { setV(e.target.value); setErr(''); }} onKeyDown={e => { if (e.key === 'Enter' && changed) run(() => renameOptionAction(id, v)); }} aria-label="Value" />
      {changed && <button className="go" type="button" disabled={pending} onClick={() => run(() => renameOptionAction(id, v))}>Save</button>}
      {changed && <button type="button" onClick={() => { setV(value); setErr(''); }}>Cancel</button>}
      {err && <span className="fmsg">{err}</span>}
      <span className="grow" />
      <button type="button" disabled={pending} onClick={() => run(() => toggleOptionAction(id, !active))}>{active ? 'Deactivate' : 'Reactivate'}</button>
      <button className="no" type="button" disabled={pending}
        onClick={() => { if (window.confirm(`Delete “${value}”?\n\nEntries that already use it keep the text, but it is no longer offered in the form.`)) run(() => deleteOptionAction(id)); }}>Delete</button>
    </div>
  );
}
