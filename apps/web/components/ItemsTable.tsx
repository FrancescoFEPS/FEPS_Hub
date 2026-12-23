'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ThemePills } from './ThemePills';

export type ItemView = {
  id: number; kind: string; status: string; title: string; subtitle: string; link: string; date: string; endDate: string; mainTheme: string; otherThemes: string;
  type: string; location: string; locationGroup: string; people: string; network: string; notes: string; relEvents: number; relPubs: number; error: string;
};
const PAGE = 100;
const STATUS_HELP: Record<string, string> = { ok: 'read by the scan', edited: 'read, then corrected by hand', manual: 'typed by hand', upcoming: 'event not over yet (not counted)', old: 'before 2022 (not counted)', pending: 'waiting to be read', error: 'could not be read' };

/** Every page read by the scan (and the entries typed by hand): search, filters, and a link to correct each one. */
export function ItemsTable({ rows }: { rows: ItemView[] }) {
  const [q, setQ] = useState(''), [kind, setKind] = useState(''), [status, setStatus] = useState(''), [year, setYear] = useState(''), [theme, setTheme] = useState('');
  const [type, setType] = useState(''), [loc, setLoc] = useState(''), [notes, setNotes] = useState(false), [page, setPage] = useState(0);
  const opts = useMemo(() => ({
    years: [...new Set(rows.map(r => r.date.slice(0, 4)).filter(Boolean))].sort().reverse(),
    themes: [...new Set(rows.map(r => r.mainTheme).filter(Boolean))].sort(),
    types: [...new Set(rows.map(r => r.type).filter(Boolean))].sort(),
    locs: [...new Set(rows.map(r => r.locationGroup).filter(Boolean))].sort(),
    statuses: [...new Set(rows.map(r => r.status))].sort(),
  }), [rows]);
  const t = q.trim().toLowerCase();
  const shown = useMemo(() => rows.filter(r =>
    (!kind || r.kind === kind) && (!status || r.status === status) && (!year || (year === 'none' ? !r.date : r.date.startsWith(year))) && (!theme || r.mainTheme === theme)
    && (!type || r.type === type) && (!loc || r.locationGroup === loc) && (!notes || r.notes) &&
    (!t || [r.title, r.subtitle, r.link, r.mainTheme, r.otherThemes, r.type, r.location, r.people, r.network, r.notes].join(' ').toLowerCase().includes(t))), [rows, t, kind, status, year, theme, type, loc, notes]);
  const pages = Math.max(1, Math.ceil(shown.length / PAGE)), cur = Math.min(page, pages - 1);
  const f = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(0); };
  return (
    <>
      <div className="toolbar">
        <input placeholder="Search (title, theme, author, network, notes…)" value={q} onChange={e => f(setQ)(e.target.value)} style={{ maxWidth: 320 }} />
        <select value={kind} onChange={e => f(setKind)(e.target.value)}><option value="">Publications and events</option><option value="publication">Publications</option><option value="event">Events</option></select>
        <select value={status} onChange={e => f(setStatus)(e.target.value)}><option value="">Every status</option>{opts.statuses.map(s => <option key={s} value={s}>{s}</option>)}</select>
        <select value={year} onChange={e => f(setYear)(e.target.value)}><option value="">Every year</option>{opts.years.map(y => <option key={y}>{y}</option>)}<option value="none">No date</option></select>
        <select value={theme} onChange={e => f(setTheme)(e.target.value)}><option value="">Every main theme</option>{opts.themes.map(x => <option key={x}>{x}</option>)}</select>
        <select value={type} onChange={e => f(setType)(e.target.value)}><option value="">Every type</option>{opts.types.map(x => <option key={x}>{x}</option>)}</select>
        <select value={loc} onChange={e => f(setLoc)(e.target.value)}><option value="">Every location group</option>{opts.locs.map(x => <option key={x}>{x}</option>)}</select>
        <label className="inline"><input type="checkbox" checked={notes} onChange={e => f(setNotes)(e.target.checked)} /> With notes</label>
      </div>
      <div className="hint">{shown.length} of {rows.length} row{rows.length === 1 ? '' : 's'}{pages > 1 ? ` · page ${cur + 1} of ${pages}` : ''}. Click a title to see or correct everything the scan read.</div>
      <div className="twrap"><table className="tbl">
        <thead><tr><th>Title</th><th>Kind</th><th>Date</th><th>Main theme · other themes · sub-themes</th><th>Type</th><th>Location</th><th>Authors / speakers</th><th>Network</th><th>Related</th><th>Status</th><th>Notes</th></tr></thead>
        <tbody>{shown.slice(cur * PAGE, cur * PAGE + PAGE).map(r => (
          <tr key={r.id}>
            <td className="strong"><Link href={`/stats/items/${r.id}`} className="editlink">{r.title || r.link}</Link>{r.subtitle && <div className="hint">{r.subtitle}</div>}</td>
            <td>{r.kind}</td><td style={{ whiteSpace: 'nowrap' }}>{r.date}{r.endDate && r.endDate !== r.date ? ` → ${r.endDate}` : ''}</td>
            <td style={{ minWidth: 240 }}><ThemePills main={r.mainTheme} others={r.otherThemes} /></td>
            <td>{r.type}</td><td>{r.location}{r.locationGroup && <div className="hint">{r.locationGroup}</div>}</td>
            <td style={{ minWidth: 160 }}>{r.people}</td><td style={{ minWidth: 140 }}>{r.network}</td>
            <td style={{ whiteSpace: 'nowrap' }}>{r.relEvents ? `${r.relEvents} event${r.relEvents > 1 ? 's' : ''}` : ''}{r.relEvents && r.relPubs ? ' · ' : ''}{r.relPubs ? `${r.relPubs} pub.` : ''}</td>
            <td><span className="badge" title={STATUS_HELP[r.status] ?? ''}>{r.status}</span>{r.error && <div className="fmsg">{r.error}</div>}</td><td style={{ minWidth: 160 }}>{r.notes}</td>
          </tr>))}
          {!shown.length && <tr><td colSpan={11} className="hint">No row matches.</td></tr>}</tbody>
      </table></div>
      {pages > 1 && <div className="row" style={{ flex: 'none', marginTop: 10 }}>
        <button type="button" disabled={cur === 0} onClick={() => setPage(cur - 1)}>← Previous</button>
        <button type="button" disabled={cur >= pages - 1} onClick={() => setPage(cur + 1)}>Next →</button></div>}
    </>
  );
}
