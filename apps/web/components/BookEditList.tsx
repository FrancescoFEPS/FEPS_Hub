'use client';
import { useState } from 'react';
import Link from 'next/link';
import type { BookView } from './BooksTable';

export function BookEditList({ rows }: { rows: BookView[] }) {
  const [q, setQ] = useState('');
  const shown = rows.filter(r => !q || [r.title, r.authors, r.topic1, r.publisher, r.type, r.year].join(' ').toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <div className="toolbar"><input placeholder="Find the book to edit (title, author, topic…)" value={q} onChange={e => setQ(e.target.value)} style={{ maxWidth: 380 }} /></div>
      <div className="hint">{shown.length > 300 ? `300 of ${shown.length} books: refine the search.` : `${shown.length} ${shown.length === 1 ? 'book' : 'books'} – click one to open its complete entry.`}</div>
      <div className="lrows" style={{ marginTop: 10 }}>{shown.slice(0, 300).map(r => (
        <Link key={r.id} href={`/books/edit/${r.id}`} className="lrow" style={{ ['--rail' as string]: '#ba0909' }}>
          <span className="ldate">{r.year} · {r.date}</span>
          <span className="ltitle">{r.title}<span className="hint"> {r.authors}</span></span>
          <span className="badge">{r.type}</span>
        </Link>))}</div>
    </>
  );
}
