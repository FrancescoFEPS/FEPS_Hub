'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import listPlugin from '@fullcalendar/list';
import { MONTH_NAMES, THEMES, dateInfo, nextDay, splitList, type EntryFields } from '@feps/core';
import { PODCAST_COLOR, rgba, textOn, themeColor } from '@/lib/ui';

export type CalEntry = EntryFields & { id: number; highlight: boolean; editedLabel: string };
const ICON: Record<string, string> = { Publication: '📘', Event: '🗓', Podcast: '🎙', Other: '▪' };

/** Description, hook and note to comms (only the ones that are filled in): shown in the list views. */
function Details({ description, hook, comms }: { description: string; hook: string; comms: string }) {
  const rows = ([['Description', description], ['Hook', hook], ['Note to comms', comms]] as const).filter(r => r[1]);
  if (!rows.length) return null;
  return <div className="ldetail">{rows.map(r => <div key={r[0]}><span className="dl">{r[0]}</span> <span className="dv">{r[1]}</span></div>)}</div>;
}

// Event = solid block; Publication = tinted block with a thick bar on the left; Podcast = own colour;
// Other = white block with a thin grey frame. "Date TBC" is not a block style: it adds an amber dashed outline to any of them.
function style(e: CalEntry) {
  const c = e.mainTheme ? themeColor(e.mainTheme) : '#6b7280';
  if (e.type === 'Podcast') return { bg: PODCAST_COLOR, tx: textOn(PODCAST_COLOR), cls: 'k-pod', c: PODCAST_COLOR };
  if (e.type === 'Publication') return { bg: rgba(c, 0.2), tx: 'var(--ink)', cls: 'k-pub', c };
  if (e.type === 'Event') return { bg: c, tx: textOn(c), cls: 'k-event', c };
  return { bg: 'var(--bg)', tx: 'var(--ink2)', cls: 'k-other', c: '#8b95a7' };
}

export function Calendar({ entries }: { entries: CalEntry[] }) {
  const [type, setType] = useState('All'), [theme, setTheme] = useState(''), [team, setTeam] = useState(''), [q, setQ] = useState('');
  const [hl, setHl] = useState(false), [conf, setConf] = useState(false);
  const [sel, setSel] = useState<number | null>(null), [vis, setVis] = useState<Date>(new Date()), [viewType, setViewType] = useState('dayGridMonth');
  const listMode = viewType.startsWith('list');
  const teamNames = useMemo(() => [...new Set(entries.flatMap(e => splitList(e.teams)))].sort(), [entries]);

  const shown = useMemo(() => entries.filter(e => {
    if (type !== 'All' && e.type !== type) return false;
    if (hl && !e.highlight) return false;
    if (conf && e.tentative) return false;
    if (theme && e.mainTheme !== theme && !splitList(e.otherThemes).includes(theme)) return false;
    if (team && !splitList(e.teams).includes(team)) return false;
    if (q && ![e.title, e.mainTheme, e.location, e.subtype, e.partners, e.description, e.hook].join(' ').toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  }), [entries, type, theme, team, q, hl, conf]);

  const events = shown.filter(e => e.exact).map(e => {
    const s = style(e);
    return {
      id: String(e.id), start: e.exact, ...(e.exactEnd && e.exactEnd > e.exact ? { end: nextDay(e.exactEnd) } : {}), allDay: true,
      title: `${e.highlight ? '⭐ ' : ''}${e.tentative ? '❓ ' : ''}${ICON[e.type] ?? ''} ${e.title}${e.status === 'TBC' ? ' (date TBC)' : ''}`,
      backgroundColor: s.bg, borderColor: s.c, textColor: s.tx,
      classNames: [...s.cls.split(' '), ...(e.status === 'TBC' ? ['tbc'] : []), ...(e.tentative ? ['tent'] : [])],
      description: e.description, hook: e.hook, comms: e.comms,
    };
  });

  const key = `${vis.getFullYear()}-${String(vis.getMonth() + 1).padStart(2, '0')}`;
  const byMonth = shown.filter(e => !e.exact && e.month && e.month <= key && key <= (e.monthEnd || e.month));
  const byYear = shown.filter(e => !e.exact && !e.month && e.year === String(vis.getFullYear()));
  const cur = entries.find(e => e.id === sel);
  const item = (e: CalEntry) => (
    <div key={e.id} className="tbc-item" onClick={() => setSel(e.id)}>
      <div className="tbc-main">
        <span className={`badge ${e.type}`}>{e.type}</span>{e.highlight ? '⭐ ' : ''}{e.tentative ? '❓ ' : ''}{e.title}
        {e.monthEnd && <span className="meta"> {dateInfo(e).label}</span>}
        {e.mainTheme && <span className="pill" style={{ background: themeColor(e.mainTheme), color: textOn(themeColor(e.mainTheme)) }}>{e.mainTheme}</span>}
      </div>
      {listMode && <Details description={e.description} hook={e.hook} comms={e.comms} />}
    </div>);

  return (
    <>
      <div className="toolbar">
        <span className="chips">{['All', 'Publication', 'Event', 'Podcast', 'Other'].map(t => <button key={t} type="button" className={'chip' + (type === t ? ' active' : '')} onClick={() => setType(t)}>{t}</button>)}</span>
        <select value={theme} onChange={e => setTheme(e.target.value)}><option value="">All themes</option>{Object.keys(THEMES).map(t => <option key={t}>{t}</option>)}</select>
        <select value={team} onChange={e => setTeam(e.target.value)}><option value="">All teams</option>{teamNames.map(t => <option key={t}>{t}</option>)}</select>
        <input placeholder="Search…" value={q} onChange={e => setQ(e.target.value)} />
        <label className="inline"><input type="checkbox" checked={hl} onChange={e => setHl(e.target.checked)} /> ⭐ Highlighted only</label>
        <label className="inline"><input type="checkbox" checked={conf} onChange={e => setConf(e.target.checked)} /> Hide not confirmed</label>
      </div>
      <div className="legend">Colour = main theme (grey = no theme).
        <span className="sw" style={{ background: 'var(--ink)', color: 'var(--bg)', fontWeight: 700 }}>Event</span>
        <span className="sw" style={{ background: 'var(--wash)', borderLeft: '4px solid var(--ink)', fontWeight: 600 }}>Publication</span>
        <span className="sw" style={{ background: PODCAST_COLOR, color: '#fff' }}>Podcast</span>
        <span className="sw" style={{ background: 'var(--bg)', border: '1px solid #8b95a7', color: 'var(--ink2)' }}>Other</span>
        <span className="sw" style={{ outline: '2px dashed #d97706', outlineOffset: 1, background: 'var(--wash)' }}>Date TBC</span>
        <span className="sw" style={{ background: 'var(--ink)', color: 'var(--bg)', opacity: 0.55 }}>❓ Not confirmed</span>
        <span className="sw" style={{ border: '1px solid #d9dee7' }}>⭐ highlighted</span></div>

      <FullCalendar plugins={[dayGridPlugin, listPlugin]} initialView="dayGridMonth" firstDay={1} weekNumbers height="auto" fixedWeekCount={false}
        headerToolbar={{ left: 'prev,next today', center: 'title', right: 'dayGridMonth,dayGridWeek,listMonth,listWeek' }}
        buttonText={{ dayGridMonth: 'Month', dayGridWeek: 'Week', listMonth: 'List month', listWeek: 'List week', today: 'Today' }}
        eventContent={arg => {
          if (!arg.view.type.startsWith('list')) return true; // other views keep the default look
          const x = arg.event.extendedProps as { description: string; hook: string; comms: string };
          return <><div>{arg.event.title}</div><Details description={x.description} hook={x.hook} comms={x.comms} /></>;
        }}
        events={events} eventClick={i => { i.jsEvent.preventDefault(); setSel(Number(i.event.id)); }}
        datesSet={i => { setVis(i.view.currentStart); setViewType(i.view.type); }} />

      {byMonth.length > 0 && <><h3>Date to be confirmed – {MONTH_NAMES[vis.getMonth()]} {vis.getFullYear()}</h3>{byMonth.map(item)}</>}
      {byYear.length > 0 && <><h3>Only the year is known – {vis.getFullYear()}</h3>{byYear.map(item)}</>}

      {cur && (
        <div className="overlay" onClick={ev => { if (ev.target === ev.currentTarget) setSel(null); }}>
          <div className="panel">
            <h2 style={{ margin: '0 0 8px' }}>{cur.highlight ? '⭐ ' : ''}{cur.tentative ? '❓ ' : ''}{cur.title}</h2>
            <div className="tags">
              <span className={`badge ${cur.type}`}>{cur.type}</span>
              {cur.highlight && <span className="badge hlb">Highlighted</span>}
              {cur.tentative && <span className="badge Other">Not confirmed yet</span>}
              {[cur.mainTheme, ...splitList(cur.otherThemes)].filter(Boolean).map(t => <span key={t} className="pill" style={{ background: themeColor(t), color: textOn(themeColor(t)) }}>{t}</span>)}
            </div>
            <div className="meta" style={{ marginTop: 8 }}>{dateInfo(cur).label}</div>
            {([['Lead organiser', cur.organiser], ['Type', cur.subtype], ['Location', cur.location], ['Subtheme(s)', cur.subthemes], ['Partners', cur.partners], ['Team(s)', cur.teams],
              ['Description', cur.description], ['Hook', cur.hook], ['Note to comms', cur.comms], ['Additional notes', cur.notes]] as const).filter(r => r[1]).map(r => (
              <div key={r[0]} className="drow"><div className="dl">{r[0]}</div><div className="dv">{r[1]}</div></div>))}
            {cur.editedLabel && <div className="pen" style={{ marginTop: 8 }}>✎ edited {cur.editedLabel}</div>}
            <div className="row" style={{ marginTop: 16 }}>
              <Link href={`/edit/${cur.id}`}><button className="go" type="button">Propose a change</button></Link>
              <button type="button" onClick={() => setSel(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
