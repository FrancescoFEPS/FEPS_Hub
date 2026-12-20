'use client';
import { useState } from 'react';

export type HistRow = { id: number; at: string; who: string; ref: string; title: string; action: string; field: string; oldValue: string; newValue: string };

/** History of changes with search and an action filter. Used by both modules (validators only). */
export function HistoryTable({ rows }: { rows: HistRow[] }) {
  const [q, setQ] = useState(''), [action, setAction] = useState('');
  const actions = [...new Set(rows.map(r => r.action))];
  const shown = rows.filter(r => (!action || r.action === action) && (!q || Object.values(r).join(' ').toLowerCase().includes(q.toLowerCase())));
  return (
    <>
      <div className="toolbar">
        <input placeholder="Search (entry, person, field, value…)" value={q} onChange={e => setQ(e.target.value)} style={{ maxWidth: 340 }} />
        <select value={action} onChange={e => setAction(e.target.value)}><option value="">All actions</option>{actions.map(a => <option key={a}>{a}</option>)}</select>
        <span className="hint">{shown.length} {shown.length === 1 ? 'change' : 'changes'}{rows.length >= 300 ? ' (the 300 most recent)' : ''}</span>
      </div>
      <div className="twrap"><table className="tbl">
        <thead><tr><th>When</th><th>Who</th><th>Entry</th><th>Action</th><th>Field</th><th>Before</th><th>After</th></tr></thead>
        <tbody>{shown.map(r => (
          <tr key={r.id}><td style={{ whiteSpace: 'nowrap' }}>{r.at}</td><td>{r.who}</td>
            <td className="strong">{r.ref && <span className="hint">{r.ref} · </span>}{r.title}</td>
            <td><span className={`badge ${r.action}`}>{r.action}</span></td><td>{r.field}</td>
            <td className="hold">{r.oldValue}</td><td className="hnew">{r.newValue}</td></tr>))}</tbody>
      </table></div>
    </>
  );
}
