'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { emptyBook, type BookFields, type Issue } from '@feps/core';
import { saveBook } from '@/app/books/actions';

type Lists = { types: string[]; publishers: string[]; printed: string[] };
const isDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

export function BookForm({ lists, initial, bookId, hasIsbn = false, hasKbr = false }: { lists: Lists; initial?: BookFields; bookId?: number; hasIsbn?: boolean; hasKbr?: boolean }) {
  const f0 = initial ?? emptyBook();
  const pubHit = lists.publishers.find(p => p.toLowerCase() === f0.publisher.toLowerCase());
  const hasOther = lists.publishers.includes('Other');
  const [type, setType] = useState(f0.type), [printed, setPrinted] = useState(f0.printed), [title, setTitle] = useState(f0.title), [authors, setAuthors] = useState(f0.authors);
  const [dx, setDx] = useState(isDay(f0.date) ? f0.date : ''), [dt, setDt] = useState(isDay(f0.date) ? '' : f0.date);
  const bru = !f0.place || f0.place.toLowerCase() === 'brussels';
  const [place, setPlace] = useState(bru ? 'Brussels' : 'Other'), [pt, setPt] = useState(bru ? '' : f0.place);
  const [pub, setPub] = useState(!f0.publisher ? '' : pubHit && pubHit !== 'Other' ? pubHit : hasOther ? 'Other' : f0.publisher);
  const [ut, setUt] = useState(f0.publisher && !(pubHit && pubHit !== 'Other') && hasOther && f0.publisher.toLowerCase() !== 'other' ? f0.publisher : '');
  const [t1, setT1] = useState(f0.topic1), [t2, setT2] = useState(f0.topic2), [link, setLink] = useState(f0.link), [notes, setNotes] = useState(f0.notes);
  const [ni, setNi] = useState(bookId ? (hasIsbn ? 'Yes' : 'No') : ''), [nk, setNk] = useState(bookId ? (hasKbr ? 'Yes' : 'No') : '');
  const [msg, setMsg] = useState('');
  const [issues, setIssues] = useState<Issue[]>([]);
  const [pending, start] = useTransition();
  const router = useRouter();
  const clear = (field: string) => setIssues(p => p.filter(i => i.field !== field));
  const bad = (k: string) => issues.find(i => i.field === k);
  const cls = (k: string, base = '') => (bad(k) ? `${base} invalid`.trim() : base);
  const fmsg = (k: string) => bad(k) && <span className="fmsg">{bad(k)!.message}</span>;
  const pubOptions = [...lists.publishers, ...(pub && !lists.publishers.includes(pub) ? [pub] : [])];
  const typeOptions = [...lists.types, ...(type && !lists.types.includes(type) ? [type] : [])];
  const printedOptions = [...lists.printed, ...(printed && !lists.printed.includes(printed) ? [printed] : [])];

  function submit() {
    setMsg(''); setIssues([]);
    start(async () => {
      const res = await saveBook({ type, title, authors, date: dx || dt, place: place === 'Other' ? pt : place, publisher: pub === 'Other' ? ut : pub, topic1: t1, topic2: t2, link, printed, notes }, ni, nk, bookId);
      if (res.ok) {
        setMsg(res.message ?? 'Submitted.');
        if (!bookId) { setType(''); setPrinted(''); setTitle(''); setAuthors(''); setDx(''); setDt(''); setPlace('Brussels'); setPt(''); setPub(''); setUt(''); setT1(''); setT2(''); setLink(''); setNotes(''); setNi(''); setNk(''); }
        else router.refresh();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const list = res.issues?.length ? res.issues : [{ field: '', message: res.error ?? 'Something went wrong.' }];
      setIssues(list);
      const el = document.getElementById('f-' + list[0].field);
      if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); (el.querySelector('input,select,textarea') as HTMLElement | null)?.focus({ preventScroll: true }); }
    });
  }
  const yn = (v: string, set: (s: string) => void, name: string) => <div className="opts">{['Yes', 'No'].map(o => <label key={o}><input type="radio" name={name} checked={v === o} onChange={() => { set(o); clear(name); }} /> {o}</label>)}</div>;

  return (
    <div className="f">
      {msg && <div className="ok">{msg}</div>}
      <div className="row">
        <label id="f-type" className={cls('type')}>Type of publication *<select value={type} onChange={e => { setType(e.target.value); clear('type'); }}><option value="">— choose —</option>{typeOptions.map(o => <option key={o}>{o}</option>)}</select>{fmsg('type')}</label>
        <label id="f-printed" className={cls('printed')}>Printed <span className="hint">(optional: can be printed later)</span><select value={printed} onChange={e => { setPrinted(e.target.value); clear('printed'); }}><option value="">— not known yet —</option>{printedOptions.map(o => <option key={o}>{o}</option>)}</select>{fmsg('printed')}</label>
      </div>
      <label id="f-title" className={cls('title')}>Title *<input value={title} onChange={e => { setTitle(e.target.value); clear('title'); }} />{fmsg('title')}</label>
      <label id="f-authors" className={cls('authors')}>Author/s or editor/s * <span className="hint">(several: separate with commas, e.g. Jane Doe, John Smith)</span><input value={authors} onChange={e => { setAuthors(e.target.value); clear('authors'); }} placeholder="First Last, First Last" />{fmsg('authors')}</label>
      <div id="f-date" className={cls('date', 'blk')}>
        <div className="row">
          <label>Expected date of publication * <span className="hint">(exact date, if known)</span><input type="date" value={dx} onChange={e => { setDx(e.target.value); if (e.target.value) setDt(''); clear('date'); }} /></label>
          <label>…or text <span className="hint">(TBC, mid 2026, September…)</span><input value={dt} onChange={e => { setDt(e.target.value); if (e.target.value) setDx(''); clear('date'); }} /></label>
        </div>{fmsg('date')}
      </div>
      <div className="row">
        <label id="f-place" className={cls('place')}>Place of publication *<select value={place} onChange={e => { setPlace(e.target.value); clear('place'); }}><option>Brussels</option><option>Other</option></select>{fmsg('place')}</label>
        {place === 'Other' && <label className={cls('place')}>Which place? *<input value={pt} onChange={e => { setPt(e.target.value); clear('place'); }} /></label>}
      </div>
      <div className="row">
        <label id="f-publisher" className={cls('publisher')}>Publisher *<select value={pub} onChange={e => { setPub(e.target.value); clear('publisher'); }}><option value="">— choose —</option>{pubOptions.map(o => <option key={o}>{o}</option>)}</select>{fmsg('publisher')}</label>
        {pub === 'Other' && <label className={cls('publisher')}>Which publisher? *<input value={ut} onChange={e => { setUt(e.target.value); clear('publisher'); }} /></label>}
      </div>
      <div className="row">
        <label id="f-topic1" className={cls('topic1')}>Topic 1 *<input value={t1} onChange={e => { setT1(e.target.value); clear('topic1'); }} />{fmsg('topic1')}</label>
        <label>Topic 2 <span className="hint">(if applicable)</span><input value={t2} onChange={e => setT2(e.target.value)} /></label>
      </div>
      <label id="f-link" className={cls('link')}>Link to the FEPS website <span className="hint">(if it exists)</span><input value={link} onChange={e => { setLink(e.target.value); clear('link'); }} placeholder="https://feps-europe.eu/..." />{fmsg('link')}</label>
      <div className="row">
        <div id="f-ni" className={cls('ni', 'blk')}><b>Do you need an ISBN number? *</b>{yn(ni, setNi, 'ni')}{fmsg('ni')}</div>
        <div id="f-nk" className={cls('nk', 'blk')}><b>Do you need a KBR number? * <span className="hint">(legal deposit)</span></b>{yn(nk, setNk, 'nk')}{fmsg('nk')}</div>
      </div>
      <div className="hint">{bookId ? (hasIsbn || hasKbr ? `This book has ${[hasIsbn && 'an ISBN', hasKbr && 'a KBR number'].filter(Boolean).join(' and ')}. Choose No to give a number back to the free numbers.` : 'This book has no ISBN / KBR number yet. Choose Yes to get the next free one.')
        : 'You do not choose the number: the next free one is assigned.'}</div>
      <label>Notes<textarea value={notes} onChange={e => setNotes(e.target.value)} /></label>
      <div className="hint">The sequential number is added automatically.</div>
      <div><button className="go" type="button" disabled={pending} onClick={submit}>{pending ? 'Sending…' : 'Submit'}</button></div>
      {issues.length > 0 && <div className="err" role="alert"><b>{issues.length === 1 ? 'One thing needs your attention:' : `${issues.length} things need your attention:`}</b>
        <ul>{issues.map((i, k) => <li key={k}>{i.message}</li>)}</ul></div>}
    </div>
  );
}
