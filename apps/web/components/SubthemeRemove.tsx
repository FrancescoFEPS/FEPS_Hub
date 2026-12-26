'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { deleteOptionAction } from '@/app/actions';

export function SubthemeRemove({ id, name }: { id: number; name: string }) {
  const [err, setErr] = useState('');
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <span className="tag">{name}
      <button type="button" disabled={pending} aria-label={`Delete ${name}`} style={{ border: 0, background: 'none', padding: '0 4px', marginLeft: 6 }}
        onClick={() => { if (window.confirm(`Delete “${name}”?\n\nEntries that already use it keep it, but it is no longer offered in the form.`)) start(async () => { const r = await deleteOptionAction(id); if (r.ok) router.refresh(); else setErr(r.error ?? 'Error'); }); }}>×</button>
      {err && <span className="fmsg">{err}</span>}
    </span>
  );
}
