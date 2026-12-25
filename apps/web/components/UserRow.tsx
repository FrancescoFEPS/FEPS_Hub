'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { MODULES } from '@feps/core';
import { setRolesAction } from '@/app/actions';

export type UserView = { id: string; name: string; email: string; role: string; modules: string[]; stats: boolean; allowed: boolean };
const LABEL: Record<string, string> = { calendar: 'Master Calendar', books: 'Publications' };

export function UserRow({ user, meId }: { user: UserView; meId?: string }) {
  const [role, setRole] = useState(user.role), [mods, setMods] = useState<string[]>(user.modules);
  const [stats, setStats] = useState(user.stats);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const self = user.id === meId;
  const same = (a: string[], b: string[]) => [...a].sort().join() === [...b].sort().join();
  const dirty = role !== user.role || (role !== 'admin' && stats !== user.stats) || (role === 'editor' && !same(mods, user.modules));
  const save = () => start(async () => {
    const r = await setRolesAction(user.id, role, role === 'editor' ? mods : [], stats);
    setMsg(r.ok ? { ok: true, text: 'Saved' } : { ok: false, text: r.error ?? 'Error' });
    if (r.ok) router.refresh();
  });
  return (
    <div className="urow" style={{ opacity: user.allowed ? 1 : 0.55 }}>
      <div className="pmain"><b>{user.name}</b>{user.name !== user.email && <span className="hint">{user.email}</span>}{!user.allowed && <span className="hint">Other domain: cannot use the site</span>}</div>
      <div className="uctl">
        <select value={role} disabled={self} onChange={e => { setRole(e.target.value); setMsg(null); }} aria-label="Role">
          <option value="member">Member</option><option value="editor">Editor</option><option value="admin">Admin</option></select>
        <div className="opts">{MODULES.map(m => (
          <label key={m}><input type="checkbox" checked={role === 'admin' || (role === 'editor' && mods.includes(m))} disabled={self || role !== 'editor'}
            onChange={() => { setMods(mods.includes(m) ? mods.filter(x => x !== m) : [...mods, m]); setMsg(null); }} /> {LABEL[m]}</label>))}
          <label><input type="checkbox" checked={role === 'admin' || stats} disabled={self || role === 'admin'} onChange={() => { setStats(!stats); setMsg(null); }} /> Statistics (view)</label></div>
        {role === 'editor' && !mods.length && <span className="hint">Tick the module(s) this editor validates.</span>}
        {msg && <span className={msg.ok ? 'hint' : 'fmsg'}>{msg.ok ? '✓ ' : ''}{msg.text}</span>}
      </div>
      <div className="uact">{self ? <span className="hint">You</span> : <button type="button" disabled={!dirty || pending} onClick={save}>{pending ? 'Saving…' : 'Save'}</button>}</div>
    </div>
  );
}
