'use client';
import { useState, useTransition } from 'react';
import { requestCancel } from '@/app/books/actions';

export function BookCancel({ bookId }: { bookId: number }) {
  const [open, setOpen] = useState(false), [reason, setReason] = useState(''), [msg, setMsg] = useState('');
  const [pending, start] = useTransition();
  if (msg) return <div className="delwrap open"><div className="ok">{msg}</div></div>;
  if (!open) return <div className="delwrap"><button className="no" type="button" onClick={() => setOpen(true)}>🗑 Cancel this entry</button></div>;
  return (
    <div className="delwrap open"><div className="card warn">
      <b>Cancel this entry?</b><span className="hint">Its ISBN and KBR numbers (if any) go back to the free numbers.</span>
      <label>Reason <span className="hint">(optional)</span><textarea value={reason} onChange={e => setReason(e.target.value)} /></label>
      <div className="row">
        <button className="no" type="button" disabled={pending} onClick={() => start(async () => { const r = await requestCancel(bookId, reason); setMsg(r.ok ? r.message ?? 'Submitted' : r.error ?? 'Error'); })}>Send the cancel request</button>
        <button type="button" onClick={() => setOpen(false)}>Keep the entry</button>
      </div>
    </div>
  </div>
  );
}
