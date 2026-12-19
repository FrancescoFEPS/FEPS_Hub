'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { THEMES, THEME_COLORS, splitList } from '@feps/core';
import { setPersonActiveAction, updatePersonAction } from '@/app/actions';
import { textOn } from '@/lib/ui';

export type PersonView = { id: number; name: string; initials: string; role: string; email: string; teams: string; portfolios: string; active: boolean };

function Row({ p, teamOptions }: { p: PersonView; teamOptions: string[] }) {
  const [edit, setEdit] = useState(false), [err, setErr] = useState('');
  const [d, setD] = useState({ name: p.name, initials: p.initials, role: p.role, email: p.email, teams: splitList(p.teams), portfolios: splitList(p.portfolios) });
  const [pending, start] = useTransition();
  const router = useRouter();
  const tog = (l: string[], v: string) => (l.includes(v) ? l.filter(x => x !== v) : [...l, v]);
  const save = () => start(async () => { const r = await updatePersonAction(p.id, d); if (r.ok) { setEdit(false); setErr(''); router.refresh(); } else setErr(r.error ?? 'Error'); });
  const toggleActive = () => start(async () => { await setPersonActiveAction(p.id, !p.active); router.refresh(); });
  return (
    <div className="person" style={{ opacity: p.active ? 1 : 0.55 }}>
      <div className="pmain">
        <div><b>{p.name}</b>{p.initials && <span className="hint"> · {p.initials}</span>}</div>
        <div className="tags">
          {splitList(p.teams).map(t => <span key={t} className="tag">{t}</span>)}
          {splitList(p.portfolios).map(t => <span key={t} className="tag col" style={{ background: THEME_COLORS[t] ?? '#6b7280', color: textOn(THEME_COLORS[t] ?? '#6b7280') }}>{t}</span>)}
        </div>
        <div className="hint">{[p.role, p.email].filter(Boolean).join(' · ')}</div>
      </div>
      <div className="pact"><button type="button" onClick={() => setEdit(e => !e)}>{edit ? 'Close' : 'Edit'}</button>
        <button type="button" disabled={pending} onClick={toggleActive}>{p.active ? 'Deactivate' : 'Reactivate'}</button></div>
      {edit && (
        <div className="f pedit">
          {err && <div className="err">{err}</div>}
          <div className="row"><label>Name *<input value={d.name} onChange={e => setD({ ...d, name: e.target.value })} /></label><label>Initials<input value={d.initials} onChange={e => setD({ ...d, initials: e.target.value })} /></label></div>
          <div className="row"><label>Role<input value={d.role} onChange={e => setD({ ...d, role: e.target.value })} /></label><label>E-mail<input type="email" value={d.email} onChange={e => setD({ ...d, email: e.target.value })} /></label></div>
          <div className="cols2">
            <div><b>Teams</b><div className="opts">{teamOptions.map(t => <label key={t}><input type="checkbox" checked={d.teams.includes(t)} onChange={() => setD({ ...d, teams: tog(d.teams, t) })} /> {t}</label>)}</div></div>
            <div><b>Portfolios</b><div className="opts">{Object.keys(THEMES).map(t => <label key={t}><input type="checkbox" checked={d.portfolios.includes(t)} onChange={() => setD({ ...d, portfolios: tog(d.portfolios, t) })} /><span className="dot" style={{ background: THEME_COLORS[t] }} /> {t}</label>)}</div></div>
          </div>
          <div className="hint">Changing the name also updates the entries that already list this person.</div>
          <div className="row" style={{ flex: 'none' }}><button className="go" type="button" disabled={pending} onClick={save}>Save</button><button type="button" onClick={() => setEdit(false)}>Cancel</button></div>
        </div>)}
    </div>
  );
}

export function PeopleList({ people, teamOptions }: { people: PersonView[]; teamOptions: string[] }) {
  const [q, setQ] = useState('');
  const t = q.trim().toLowerCase();
  const shown = people.filter(p => !t || [p.name, p.initials, p.role, p.email, p.teams, p.portfolios].join(' ').toLowerCase().includes(t));
  return (
    <>
      <div className="toolbar"><input placeholder="Search by name, initials, team or portfolio…" value={q} onChange={e => setQ(e.target.value)} style={{ maxWidth: 360 }} /><span className="hint">{shown.length} {shown.length === 1 ? 'person' : 'people'}</span></div>
      <div className="rows">{shown.map(p => <Row key={p.id} p={p} teamOptions={teamOptions} />)}</div>
    </>
  );
}
