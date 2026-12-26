'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { addStatsSubThemes, isSubItem, problems, themeInfo } from '@feps/core';
import { textOn, themeColor } from '@/lib/ui';
import { TypeSelect } from './TypeSelect';

export type RelLink = { title: string; url: string };
export type ItemView = {
  id: number; kind: string; status: string; title: string; subtitle: string; link: string; date: string; endDate: string; mainTheme: string; otherThemes: string;
  type: string; location: string; locationGroup: string; people: string; network: string; notes: string; relEvents: RelLink[]; relPubs: RelLink[]; error: string; replacedBy: number;
};
const PAGE = 100;
const STATUS_HELP: Record<string, string> = { ok: 'read by the scan', edited: 'read, then corrected by hand', manual: 'typed by hand', upcoming: 'event not over yet (not counted)', old: 'before 2022 (not counted)', pending: 'waiting to be read', error: 'could not be read' };
const pathOf = (u: string) => { try { return new URL(u).pathname; } catch { return u; } };

/** Main theme: the whole cell in the colour of the theme. */
function MainCell({ main }: { main: string }) {
  const one = main.split(',').map(x => x.trim()).filter(Boolean);
  const c = one.length === 1 ? themeColor(one[0]) : '';
  return <td style={c ? { background: c, color: textOn(c), fontWeight: 600, minWidth: 130 } : { minWidth: 130 }}>{main}</td>;
}
/** Other themes and sub-themes: each name in the colour of its main theme. */
function OtherCell({ others }: { others: string }) {
  const list = others.split(',').map(x => x.trim()).filter(Boolean);
  return <td style={{ minWidth: 170 }}>{list.map((t, i) => { const m = themeInfo(t); return (
    <span key={t} style={{ color: m.main ? themeColor(m.main) : 'var(--mute)', fontWeight: 600 }} title={m.sub ? `Sub-theme of ${m.main}` : m.main ? 'Other theme' : 'Not in the list of the statistics'}>{t}{i < list.length - 1 ? ', ' : ''}</span>); })}</td>;
}
const Links = ({ list }: { list: RelLink[] }) => <td style={{ minWidth: 200 }}>{list.map((l, i) => <div key={i}><a href={l.url} target="_blank" rel="noreferrer">{l.title || pathOf(l.url)}</a></div>)}</td>;

/** Every page of one kind read by the scan (and the entries typed by hand): search, filters, and a link to correct each one. */
export function ItemsTable({ rows, kind, subthemes }: { rows: ItemView[]; kind: 'publication' | 'event'; subthemes: Record<string, string[]> }) {
  addStatsSubThemes(subthemes);
  const ev = kind === 'event';
  const [q, setQ] = useState(''), [status, setStatus] = useState(''), [year, setYear] = useState(''), [theme, setTheme] = useState('');
  const [type, setType] = useState(''), [loc, setLoc] = useState(''), [notes, setNotes] = useState(false), [page, setPage] = useState(0);
  const [fix, setFix] = useState(false);
  const [sb, setSb] = useState('');
  const toFix = (r: ItemView) => (r.replacedBy ? [] : problems(r));
  const fixCount = rows.filter(r => toFix(r).length).length;
  // events that are not over are not counted: they only show when the status "upcoming" is chosen
  const listed = useMemo(() => rows.filter(r => r.status !== 'upcoming'), [rows]);
  const upcoming = rows.length - listed.length;
  const opts = useMemo(() => ({
    years: [...new Set(listed.map(r => r.date.slice(0, 4)).filter(Boolean))].sort().reverse(),
    themes: [...new Set(listed.map(r => r.mainTheme).filter(Boolean))].sort(),
    types: [...new Set(listed.map(r => r.type).filter(Boolean))].sort(),
    locs: [...new Set(listed.map(r => r.locationGroup).filter(Boolean))].sort(),
    statuses: [...new Set(rows.map(r => r.status))].sort(),
  }), [rows, listed]);
  const t = q.trim().toLowerCase();
  const shown = useMemo(() => (status === 'upcoming' ? rows : listed).filter(r =>
    (!status || r.status === status) && (!year || (year === 'none' ? !r.date : r.date.startsWith(year))) && (!theme || r.mainTheme === theme)
    && (!type || r.type === type) && (!loc || r.locationGroup === loc) && (!notes || r.notes) && (!fix || toFix(r).length > 0) && (!sb || (sb === 'only' ? isSubItem(r) : sb === 'none' ? !isSubItem(r) : r.replacedBy > 0)) &&
    (!t || [r.title, r.subtitle, r.link, r.mainTheme, r.otherThemes, r.type, r.location, r.people, r.network, r.notes].join(' ').toLowerCase().includes(t))), [rows, t, status, year, theme, type, loc, notes, fix, sb]); // eslint-disable-line react-hooks/exhaustive-deps
  const pages = Math.max(1, Math.ceil(shown.length / PAGE)), cur = Math.min(page, pages - 1);
  const f = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(0); };
  const noun = ev ? 'event' : 'publication';
  return (
    <>
      <div className="toolbar">
        <button type="button" className={'chip' + (fix ? ' active' : '')} aria-pressed={fix} onClick={() => f(setFix)(!fix)}>⚠ Missing or errors {fixCount}</button>
        <input placeholder="Search (title, theme, author, network, notes…)" value={q} onChange={e => f(setQ)(e.target.value)} style={{ maxWidth: 320 }} />
        <select value={status} onChange={e => f(setStatus)(e.target.value)}><option value="">Every status</option>{opts.statuses.map(s => <option key={s} value={s}>{s}</option>)}</select>
        <select value={year} onChange={e => f(setYear)(e.target.value)}><option value="">Every year</option>{opts.years.map(y => <option key={y}>{y}</option>)}<option value="none">No date</option></select>
        <select value={theme} onChange={e => f(setTheme)(e.target.value)}><option value="">Every main theme</option>{opts.themes.map(x => <option key={x}>{x}</option>)}</select>
        <select value={type} onChange={e => f(setType)(e.target.value)}><option value="">Every type</option>{opts.types.map(x => <option key={x}>{x}</option>)}</select>
        {!ev && <select value={sb} onChange={e => f(setSb)(e.target.value)} aria-label="Sub-publications"><option value="">With sub-publications</option><option value="only">Only sub-publications</option><option value="none">Without sub-publications</option><option value="parents">Pages holding sub-publications</option></select>}
        {ev && <select value={loc} onChange={e => f(setLoc)(e.target.value)}><option value="">Every location group</option>{opts.locs.map(x => <option key={x}>{x}</option>)}</select>}
        <label className="inline"><input type="checkbox" checked={notes} onChange={e => f(setNotes)(e.target.checked)} /> With notes</label>
      </div>
      <div className="hint">{shown.length} of {status === 'upcoming' ? rows.length : listed.length} {noun}s{upcoming && status !== 'upcoming' ? ` · ${upcoming} upcoming hidden (not counted)` : ''}{pages > 1 ? ` · page ${cur + 1} of ${pages}` : ''}. Click a title to see or correct everything the scan read.</div>
      <div className="twrap"><table className="tbl">
        <thead><tr><th>Title</th><th>Link</th>{ev ? <><th>Start date</th><th>End date</th><th>Location</th><th>Location group</th><th>Type</th></> : <th>Date</th>}
          <th>Main theme</th><th>Other themes</th>{!ev && <th>Type of publication</th>}<th>{ev ? 'Speakers' : 'Authors'}</th><th>Network</th>
          {ev && <th>Related publications</th>}<th>Related events</th><th>Status</th><th>Notes</th></tr></thead>
        <tbody>{shown.slice(cur * PAGE, cur * PAGE + PAGE).map(r => (
          <tr key={r.id}>
            <td className="strong" style={toFix(r).length ? { borderLeft: '4px solid #e07b00' } : undefined}>{fix && toFix(r).map(p => <div key={p} className="fmsg">⚠ {p}</div>)}<Link href={`/stats/items/${r.id}`} className="editlink">{r.title || r.link}</Link>{isSubItem(r) && <div><span className="badge">↳ Sub-{noun}</span></div>}{r.subtitle && <div className="hint">{r.subtitle}</div>}</td>
            <td>{r.link.startsWith('http') ? <a href={r.link.replace(/#.*$/, '')} target="_blank" rel="noreferrer">{pathOf(r.link)}</a> : ''}</td>
            {ev ? <><td style={{ whiteSpace: 'nowrap' }}>{r.date}</td><td style={{ whiteSpace: 'nowrap' }}>{r.endDate}</td><td>{r.location}</td><td>{r.locationGroup}</td><td>{r.type}</td></> : <td style={{ whiteSpace: 'nowrap' }}>{r.date}</td>}
            <MainCell main={r.mainTheme} /><OtherCell others={r.otherThemes} />{!ev && <td>{isSubItem(r) ? <TypeSelect key={`${r.id}-${r.type}`} id={r.id} value={r.type} types={[...new Set(['Book', 'Policy Brief', 'Policy Study', 'Other Publication', ...opts.types])].sort()} /> : r.type}</td>}
            <td style={{ minWidth: 160 }}>{r.people}</td><td style={{ minWidth: 140 }}>{r.network}</td>
            {ev && <Links list={r.relPubs} />}<Links list={r.relEvents} />
            <td><span className="badge" title={STATUS_HELP[r.status] ?? ''}>{r.status}</span>{r.error && <div className="fmsg">{r.error}</div>}
              {r.replacedBy > 0 && <div className="hint">not counted: {r.replacedBy} sub-entr{r.replacedBy === 1 ? 'y' : 'ies'} instead</div>}
              {toFix(r).map(p => <div key={p} className="fmsg">⚠ {p}</div>)}</td><td style={{ minWidth: 160 }}>{r.notes}</td>
          </tr>))}
          {!shown.length && <tr><td colSpan={ev ? 15 : 11} className="hint">No row matches.</td></tr>}</tbody>
      </table></div>
      {pages > 1 && <div className="row" style={{ flex: 'none', marginTop: 10 }}>
        <button type="button" disabled={cur === 0} onClick={() => setPage(cur - 1)}>← Previous</button>
        <button type="button" disabled={cur >= pages - 1} onClick={() => setPage(cur + 1)}>Next →</button></div>}
    </>
  );
}
