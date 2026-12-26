'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { setSubTypeAction } from '@/app/stats/actions';

/** Type of one sub-publication, saved as soon as it is chosen. */
export function TypeSelect({ id, value, types }: { id: number; value: string; types: string[] }) {
  const [type, setType] = useState(value), [err, setErr] = useState('');
  const [busy, start] = useTransition();
  const router = useRouter();
  return <><select aria-label="Type of publication" value={type} disabled={busy} style={{ width: 190 }}
    onChange={e => { const v = e.target.value; setType(v); setErr(''); start(async () => { const r = await setSubTypeAction(id, v).catch(() => ({ ok: false, message: 'Not saved: try again.' })); if (r.ok) router.refresh(); else { setType(value); setErr(r.message); } }); }}>
    <option value="">— no type —</option>{[...new Set([...types, ...(type ? [type] : [])])].map(t => <option key={t}>{t}</option>)}</select>{err && <span className="fmsg">{err}</span>}</>;
}
