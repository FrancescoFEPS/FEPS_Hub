'use client';
import { useMemo, useState } from 'react';
import { EXPORT_FIELDS, THEMES, TYPES, exportRows, splitList, type ExportEntry } from '@feps/core';

export function ExportForm({ entries }: { entries: ExportEntry[] }) {
  const [from, setFrom] = useState(''), [to, setTo] = useState('');
  const [types, setTypes] = useState<string[]>([...TYPES]), [main, setMain] = useState(''), [team, setTeam] = useState('');
  const [hlOnly, setHl] = useState(false), [confirmedOnly, setConf] = useState(false);
  const [fields, setFields] = useState<string[]>(EXPORT_FIELDS.filter(f => f.on).map(f => f.k));
  const [layout, setLayout] = useState('Calendar'), [title, setTitle] = useState('');
  const opt = { title, from, to, types, main, team, hlOnly, confirmedOnly, fields, layout };
  const teams = useMemo(() => [...new Set(entries.flatMap(e => splitList(e.teams)))].sort(), [entries]);
  const count = useMemo(() => exportRows(entries, opt).length, [entries, from, to, types, main, team, hlOnly, confirmedOnly]); // eslint-disable-line react-hooks/exhaustive-deps
  const tog = (l: string[], v: string) => (l.includes(v) ? l.filter(x => x !== v) : [...l, v]);
  const go = () => {
    const p = new URLSearchParams({ title, from, to, types: types.join(','), main, team, hl: hlOnly ? '1' : '', conf: confirmedOnly ? '1' : '', fields: fields.join(','), layout });
    window.location.href = '/export/docx?' + p.toString();
  };
  return (
    <div className="f">
      <h3>Which entries?</h3>
      <div className="row"><label>From<input type="date" value={from} onChange={e => setFrom(e.target.value)} /></label><label>To<input type="date" value={to} onChange={e => setTo(e.target.value)} /></label></div>
      <div className="opts">{TYPES.map(t => <label key={t}><input type="checkbox" checked={types.includes(t)} onChange={() => setTypes(tog(types, t))} /> {t}</label>)}</div>
      <div className="row">
        <label>Theme<select value={main} onChange={e => setMain(e.target.value)}><option value="">All themes</option>{Object.keys(THEMES).map(t => <option key={t}>{t}</option>)}</select></label>
        <label>Team member<select value={team} onChange={e => setTeam(e.target.value)}><option value="">All teams</option>{teams.map(t => <option key={t}>{t}</option>)}</select></label>
      </div>
      <div className="opts">
        <label><input type="checkbox" checked={hlOnly} onChange={e => setHl(e.target.checked)} /> ⭐ Highlighted only</label>
        <label><input type="checkbox" checked={confirmedOnly} onChange={e => setConf(e.target.checked)} /> Leave out the not confirmed entries</label></div>
      <h3>Layout</h3>
      <div className="opts">{['Calendar', 'List'].map(l => <label key={l}><input type="radio" checked={layout === l} onChange={() => setLayout(l)} /> {l}</label>)}</div>
      <div className="hint">Calendar: one table by month and week (Date, Title, Description, Theme(s) & subtheme(s), Partners, Team as initials), landscape page. List: one block per entry, grouped by month.</div>
      {layout === 'List' && <>
        <h3>What to include?</h3>
        <div className="row"><button type="button" onClick={() => setFields(EXPORT_FIELDS.map(f => f.k))}>Tick all</button><button type="button" onClick={() => setFields([])}>Untick all</button></div>
        <div className="opts">{EXPORT_FIELDS.map(f => <label key={f.k}><input type="checkbox" checked={fields.includes(f.k)} onChange={() => setFields(tog(fields, f.k))} /> {f.label}</label>)}</div></>}
      <label>Document title <span className="hint">(empty = the year, like “2027”)</span><input value={title} onChange={e => setTitle(e.target.value)} /></label>
      <div className="row"><button className="go" type="button" disabled={(layout === 'List' && !fields.length) || !types.length || !count} onClick={go}>Download Word (.docx)</button><span className="hint">{count} {count === 1 ? 'entry matches' : 'entries match'}</span></div>
    </div>
  );
}
