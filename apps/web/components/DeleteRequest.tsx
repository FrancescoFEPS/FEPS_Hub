'use client';
import { useState, useTransition } from 'react';
import { requestDelete } from '@/app/actions';

export function DeleteRequest({ entryId }: { entryId: number }) {
  const [open, setOpen] = useState(false), [reason, setReason] = useState(''), [msg, setMsg] = useState('');
  const [pending, start] = useTransition();
  if (msg) return <div className="delwrap open"><div className="ok">{msg}</div></div>;
  if (!open) return <div className="delwrap"><button className="no" type="button" onClick={() => setOpen(true)}>Request deletion</button></div>;
  return (
    <div className="delwrap open"><div className="card warn">
      <b>Request the deletion of this entry?</b>
      <label>Reason <span className="hint">(optional)</span><textarea value={reason} onChange={e => setReason(e.target.value)} /></label>
      <div className="row">
        <button className="no" type="button" disabled={pending} onClick={() => start(async () => { const r = await requestDelete(entryId, reason); setMsg(r.ok ? r.message ?? 'Submitted' : r.error ?? 'Error'); })}>Send the deletion request</button>
        <button type="button" onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </div>
  </div>
  );
}
