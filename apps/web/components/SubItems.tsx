'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import type { PageDoc } from '@feps/core';
import { TypeSelect } from './TypeSelect';
import { addSubItemsAction, deleteManualItemAction, findDocumentsAction, setSubTypeAction } from '@/app/stats/actions';

export type SubRow = { id: number; title: string; date: string; people: string; pdf: string; type: string };
type Draft = PageDoc & { date: string; on: boolean; type: string };

/** The documents inside one page. As soon as there is one, the page itself is no longer counted. */
export function SubItems({ id, date, subs, types, pageType }: { id: number; date: string; subs: SubRow[]; types: string[]; pageType: string }) {
  const [kindOf, setKindOf] = useState(pageType);
  const options = <><option value="">— no type —</option>{types.map(t => <option key={t}>{t}</option>)}</>;
  const [docs, setDocs] = useState<Draft[]>([]), [title, setTitle] = useState(''), [authors, setAuthors] = useState(''), [day, setDay] = useState(date);
  const [msg, setMsg] = useState<{ ok: boolean; message: string } | null>(null);
  const [busy, start] = useTransition();
  const router = useRouter();
  const patch = (i: number, p: Partial<Draft>) => setDocs(docs.map((d, j) => (j === i ? { ...d, ...p } : d)));
  const find = () => start(async () => {
    const r = await findDocumentsAction(id);
    setMsg(r);
    setDocs((r.docs ?? []).filter(d => !subs.some(s => s.pdf === d.url)).map(d => ({ ...d, date, on: true, type: pageType })));
  });
  const add = (list: { url: string; title: string; authors: string; date: string; type: string }[], after: () => void) => start(async () => {
    const r = await addSubItemsAction(id, list);
    setMsg(r);
    if (r.ok) { after(); router.refresh(); }
  });
  const chosen = docs.filter(d => d.on);
  return (
    <div className="f">
      <h3>Documents inside this page</h3>
      <div className="hint">{subs.length ? `This page holds ${subs.length} sub-entr${subs.length === 1 ? 'y' : 'ies'}: they are counted, the page itself is not.` : 'If this page holds several publications, add them here: they will be counted instead of the page.'} Each one takes the theme and network of the page; choose its type here (the type of the page is proposed).</div>
      {subs.length > 0 && <div className="rows">{subs.map(s => (
        <div key={s.id} className="rowline">
          <span><Link href={`/stats/items/${s.id}`} className="editlink">{s.title}</Link> <span className="hint">{s.date}{s.people ? ` · ${s.people}` : ''}</span></span>
          <span className="grow" />
          <TypeSelect key={`${s.id}-${s.type}`} id={s.id} value={s.type} types={types} />
          {s.pdf && <a href={s.pdf} target="_blank" rel="noreferrer">PDF</a>}
          <button type="button" className="no" disabled={busy} onClick={() => { if (window.confirm(`Delete “${s.title}”?`)) start(async () => { setMsg(await deleteManualItemAction(s.id)); router.refresh(); }); }}>Delete</button>
        </div>))}</div>}
      <div><button type="button" disabled={busy} onClick={find}>{busy ? 'Working…' : 'Find the PDFs of this page'}</button></div>
      {msg && <div className={msg.ok ? 'ok' : 'err'} role="status">{msg.message}</div>}
      {docs.length > 0 && <>
        <div className="rows">{docs.map((d, i) => (
          <div key={d.url} className="rowline">
            <input type="checkbox" checked={d.on} onChange={e => patch(i, { on: e.target.checked })} aria-label="Add this document" />
            <input value={d.title} onChange={e => patch(i, { title: e.target.value })} aria-label="Title" style={{ flex: 1, minWidth: 240 }} />
            <input type="date" value={d.date} onChange={e => patch(i, { date: e.target.value })} aria-label="Date" style={{ width: 160 }} />
            <select value={d.type} onChange={e => patch(i, { type: e.target.value })} aria-label="Type of publication" style={{ width: 190 }}>{options}</select>
            <a href={d.url} target="_blank" rel="noreferrer">PDF</a>
            <div className="hint" style={{ width: '100%' }}>{d.authors}{d.year && !d.date.startsWith(d.year) ? ` · the page says (${d.year}): check the date` : ''}</div>
          </div>))}</div>
        <div><button type="button" className="go" disabled={busy || !chosen.length} onClick={() => add(chosen, () => setDocs([]))}>Add {chosen.length} sub-entr{chosen.length === 1 ? 'y' : 'ies'}</button></div>
      </>}
      <b>Or type one</b>
      <div className="row">
        <label>Title<input value={title} onChange={e => setTitle(e.target.value)} /></label>
        <label>Authors<input value={authors} onChange={e => setAuthors(e.target.value)} /></label>
        <label>Date<input type="date" value={day} onChange={e => setDay(e.target.value)} /></label>
        <label>Type<select value={kindOf} onChange={e => setKindOf(e.target.value)}>{options}</select></label>
      </div>
      <div><button type="button" disabled={busy || !title.trim()} onClick={() => add([{ url: '', title, authors, date: day, type: kindOf }], () => { setTitle(''); setAuthors(''); })}>Add this sub-entry</button></div>
    </div>
  );
}
