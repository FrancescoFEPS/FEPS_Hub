'use client';
import { useState } from 'react';
import Link from 'next/link';
import { MONTH_NAMES, dateInfo, sortKey } from '@feps/core';
import { themeColor, textOn } from '@/lib/ui';
import type { CalEntry } from './Calendar';

const ICON: Record<string, string> = { Publication: '📘', Event: '🗓', Podcast: '🎙', Other: '▪' };
const groupOf = (e: CalEntry) => {
  const k = sortKey(e);
  if (/^\d{4}-13$/.test(k)) return 'Year only – ' + k.slice(0, 4);
  if (/^\d{4}-\d{2}/.test(k)) return MONTH_NAMES[+k.slice(5, 7) - 1] + ' ' + k.slice(0, 4);
  return 'No date';
};

export function EditList({ entries }: { entries: CalEntry[] }) {
  const [type, setType] = useState('All'), [q, setQ] = useState('');
  const rows = entries.filter(e => (type === 'All' || e.type === type) && (!q || [e.title, e.mainTheme, e.location, e.subtype, dateInfo(e).label].join(' ').toLowerCase().includes(q.toLowerCase())));
  const groups: [string, CalEntry[]][] = [];
  for (const e of rows) { const g = groupOf(e); const last = groups[groups.length - 1]; if (last && last[0] === g) last[1].push(e); else groups.push([g, [e]]); }
  return (
    <>
      <div className="toolbar">
        <span className="chips">{['All', 'Publication', 'Event', 'Podcast', 'Other'].map(t => (
          <button key={t} type="button" className={'chip' + (type === t ? ' active' : '')} onClick={() => setType(t)}>{t} {t === 'All' ? entries.length : entries.filter(e => e.type === t).length}</button>))}</span>
        <input placeholder="Search by title, theme, location…" value={q} onChange={e => setQ(e.target.value)} style={{ maxWidth: 340 }} />
      </div>
      {!rows.length && <p className="hint">No entry found.</p>}
      {groups.map(([g, list]) => (
        <section key={g}>
          <div className="lgroup">{g}<span>{list.length}</span></div>
          <div className="lrows">{list.map(e => (
            <Link key={e.id} href={`/edit/${e.id}`} className="lrow" style={{ ['--rail' as string]: e.mainTheme ? themeColor(e.mainTheme) : '#b6bfcf' }}>
              <span className="ldate" title={dateInfo(e).label}>{dateInfo(e, true).label}</span>
              <span className="ltitle">{ICON[e.type]} {e.highlight ? '⭐ ' : ''}{e.tentative ? '❓ ' : ''}{e.title}
                {e.subtype && <span className="hint"> {e.subtype}</span>}
                {e.editedLabel && <span className="pen" title={`edited ${e.editedLabel}`}> ✎</span>}</span>
              {e.mainTheme ? <span className="pill" style={{ background: themeColor(e.mainTheme), color: textOn(themeColor(e.mainTheme)) }}>{e.mainTheme}</span> : <span />}
            </Link>))}</div>
        </section>))}
    </>
  );
}
