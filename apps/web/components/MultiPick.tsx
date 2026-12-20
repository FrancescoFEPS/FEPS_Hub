'use client';
import { useState } from 'react';

/** Search-as-you-type multi select: scales to hundreds of names. Search also matches hints (teams, portfolios) and initials.
 *  allowNew: a typed value that is not in the list can be added with Enter (new partners). */
export function MultiPick({ options, value, onChange, placeholder, hints = {}, searchExtra = {}, groups = [], portfolios = [], allowNew = false, missingLabel = ' (inactive)' }: {
  options: string[]; value: string[]; onChange: (v: string[]) => void; placeholder?: string;
  hints?: Record<string, string>; searchExtra?: Record<string, string>; allowNew?: boolean; missingLabel?: string;
  groups?: { name: string; members: string[] }[]; portfolios?: { name: string; color?: string; members: string[] }[];
}) {
  const [q, setQ] = useState(''), [open, setOpen] = useState(false);
  const term = q.trim().toLowerCase();
  const matches = options.filter(o => !value.includes(o) && (o + ' ' + (hints[o] ?? '') + ' ' + (searchExtra[o] ?? '')).toLowerCase().includes(term));
  const canAddNew = allowNew && !!q.trim() && ![...options, ...value].some(o => o.toLowerCase() === term);
  const add = (v: string) => { onChange([...value, v]); setQ(''); };
  const addAll = (members: string[]) => onChange([...value, ...members.filter(m => !value.includes(m))]);
  return (
    <div className="pick">
      {(groups.length > 0 || portfolios.length > 0) && (
        <div className="addgroups">
          {groups.length > 0 && <select value="" aria-label="Add a whole team" onChange={e => { const g = groups.find(x => x.name === e.target.value); if (g) addAll(g.members); }}>
            <option value="">+ Add a whole team…</option>{groups.map(g => <option key={g.name} value={g.name}>{g.name} ({g.members.length})</option>)}</select>}
          {portfolios.length > 0 && <select value="" aria-label="Add a whole portfolio" onChange={e => { const g = portfolios.find(x => x.name === e.target.value); if (g) addAll(g.members); }}>
            <option value="">+ Add a whole portfolio…</option>{portfolios.map(g => <option key={g.name} value={g.name}>{g.name} ({g.members.length})</option>)}</select>}
        </div>)}
      {value.length > 0 && <div className="tags">{value.map(v => (
        <span className="tag" key={v}>{v}{options.includes(v) ? '' : missingLabel}
          <button type="button" className="x" aria-label={`Remove ${v}`} onClick={() => onChange(value.filter(x => x !== v))}>×</button></span>))}</div>}
      <input value={q} placeholder={placeholder} autoComplete="off"
        onChange={e => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={e => {
          if (e.key === 'Enter') { e.preventDefault(); if (matches[0]) add(matches[0]); else if (canAddNew) add(q.trim()); }
          else if (e.key === 'Backspace' && !q && value.length) onChange(value.slice(0, -1));
          else if (e.key === 'Escape') setOpen(false);
        }} />
      {open && <ul className="menu">
        {matches.slice(0, 60).map(m => <li key={m}><button type="button" onMouseDown={e => { e.preventDefault(); add(m); }}>{m}{hints[m] && <span className="hint"> · {hints[m]}</span>}</button></li>)}
        {canAddNew && <li><button type="button" className="newopt" onMouseDown={e => { e.preventDefault(); add(q.trim()); }}>+ Add “{q.trim()}”</button></li>}
        {!matches.length && !canAddNew && <li className="hint">{options.length ? 'No match' : 'The list is empty'}</li>}
      </ul>}
    </div>
  );
}
