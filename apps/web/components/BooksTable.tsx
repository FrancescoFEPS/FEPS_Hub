'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { BOOK_HEADERS } from '@feps/core';

export type BookView = { id: number; year: string; seq: number; type: string; title: string; authors: string; date: string; place: string; publisher: string;
  deposit: string; isbn: string; topic1: string; topic2: string; link: string; printed: string; notes: string; reason?: string };

export function BooksTable({ rows, readOnly = false }: { rows: BookView[]; readOnly?: boolean }) {
  const [type, setType] = useState('All'), [year, setYear] = useState('All'), [q, setQ] = useState('');
  const types = useMemo(() => [...new Set(rows.map(r => r.type).filter(Boolean))], [rows]);
  const years = useMemo(() => [...new Set(rows.map(r => r.year))].sort().reverse(), [rows]);
  const shown = rows.filter(r => (type === 'All' || r.type === type) && (year === 'All' || r.year === year)
    && (!q || Object.values(r).join(' ').toLowerCase().includes(q.toLowerCase())));
  const cell = (r: BookView) => [r.seq, r.type, r.title, r.authors, r.date, r.place, r.publisher, r.deposit, r.isbn, r.topic1, r.topic2, r.link, r.printed, r.notes, r.year];
  return (
    <>
      <div className="toolbar">
        <span className="chips">{['All', ...types].map(t => (
          <button key={t} type="button" className={'chip' + (type === t ? ' active' : '')} onClick={() => setType(t)}>{t} {t === 'All' ? rows.length : rows.filter(r => r.type === t).length}</button>))}</span>
        <select value={year} onChange={e => setYear(e.target.value)}><option value="All">All years</option>{years.map(y => <option key={y}>{y}</option>)}</select>
        <input placeholder="Search (title, author, topic, publisher…)" value={q} onChange={e => setQ(e.target.value)} style={{ maxWidth: 320 }} />
      </div>
      <div className="hint">{shown.length} {shown.length === 1 ? 'book' : 'books'}</div>
      <div className="twrap"><table className="tbl">
        <thead><tr>{!readOnly && <th />}{BOOK_HEADERS.map(h => <th key={h}>{h}</th>)}{readOnly && <th>Reason</th>}</tr></thead>
        <tbody>{shown.map(r => (
          <tr key={r.id}>
            {!readOnly && <td><Link href={`/books/edit/${r.id}`} className="editlink">Edit</Link></td>}
            {cell(r).map((c, i) => <td key={i} className={i === 2 ? 'strong' : ''}>{i === 11 && /^https?:/i.test(String(c)) ? <a href={String(c)} target="_blank" rel="noreferrer">Open</a> : String(c)}</td>)}
            {readOnly && <td>{r.reason}</td>}
          </tr>))}</tbody>
      </table></div>
    </>
  );
}
