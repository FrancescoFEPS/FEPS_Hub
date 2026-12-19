'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { deleteNumberAction } from '@/app/books/actions';

export function NumberRow({ id, number, used, usedBy }: { id: number; number: string; used: boolean; usedBy: string }) {
  const [err, setErr] = useState('');
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <div className="rowline" style={{ opacity: used ? 0.6 : 1 }}>
      <span>{number}</span>
      <span className="grow" />
      {err && <span className="fmsg">{err}</span>}
      <span className="hint">{used ? usedBy : 'free'}</span>
      {used ? <button type="button" disabled title="A number used by a book cannot be deleted">Delete</button>
        : <button className="no" type="button" disabled={pending} onClick={() => { if (window.confirm(`Delete ${number}?`)) start(async () => { const r = await deleteNumberAction(id); if (r.ok) router.refresh(); else setErr(r.error ?? 'Error'); }); }}>Delete</button>}
    </div>
  );
}
