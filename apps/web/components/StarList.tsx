'use client';
import { useState } from 'react';
import { themeColor } from '@/lib/ui';
import { StarButton } from './StarButton';

export type StarRow = { id: number; title: string; type: string; mainTheme: string; label: string; highlight: boolean };

/** Gold star for entries that are already in the calendar. Comms team only (this page is admin only). */
export function StarList({ rows }: { rows: StarRow[] }) {
  const [q, setQ] = useState(''), [only, setOnly] = useState(false);
  const shown = rows.filter(r => (!only || r.highlight) && (!q || (r.title + ' ' + r.mainTheme + ' ' + r.label).toLowerCase().includes(q.toLowerCase())));
  return (
    <>
      <div className="toolbar">
        <input placeholder="Search an entry…" value={q} onChange={e => setQ(e.target.value)} style={{ maxWidth: 320 }} />
        <label className="inline"><input type="checkbox" checked={only} onChange={e => setOnly(e.target.checked)} /> Highlighted only ({rows.filter(r => r.highlight).length})</label>
      </div>
      <div className="lrows">
        {!shown.length && <div className="lrow hint">No entry found.</div>}
        {shown.map(r => (
          <div key={r.id} className="lrow" style={{ ['--rail' as string]: r.mainTheme ? themeColor(r.mainTheme) : '#b6bfcf' }}>
            <span className="ldate">{r.label}</span>
            <span className="ltitle">{r.title}<span className="hint"> {r.type}</span></span>
            <StarButton entryId={r.id} on={r.highlight} />
          </div>))}
      </div>
    </>
  );
}
