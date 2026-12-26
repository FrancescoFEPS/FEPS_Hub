'use client';
import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { MONTH_NAMES, ORGANISERS, THEMES, TYPES, emptyEntry, splitList, type EntryFields, type Issue } from '@feps/core';
import { saveEntry } from '@/app/actions';
import { MultiPick } from './MultiPick';
import { themeColor, textOn } from '@/lib/ui';

/** Months offered: from January of the current year to December two years later (last year's months disappear on 1 January). */
function monthChoices(extra: string[]) {
  const y = new Date().getFullYear(), out: { value: string; label: string }[] = [];
  for (let yy = y; yy <= y + 2; yy++) for (let m = 0; m < 12; m++) out.push({ value: `${yy}-${String(m + 1).padStart(2, '0')}`, label: `${MONTH_NAMES[m]} ${yy}` });
  for (const v of extra) if (v && !out.some(o => o.value === v)) out.push({ value: v, label: `${MONTH_NAMES[+v.slice(5) - 1]} ${v.slice(0, 4)}` }); // an old entry keeps its month
  return out.sort((a, b) => (a.value < b.value ? -1 : 1));
}
const FIELD_OF: Record<string, string> = { exact: 'date', exactEnd: 'date', month: 'date', monthEnd: 'date', year: 'date' };

type Group = { name: string; members: string[] };
export function EntryForm({ people, hints, initials, groups, portfolios, partners, pubTypes, eventTypes, initial, entryId, subthemes }: {
  subthemes: Record<string, string[]>;
  people: string[]; hints: Record<string, string>; initials: Record<string, string>; groups: Group[]; portfolios: (Group & { color?: string })[]; partners: string[];
  pubTypes: string[]; eventTypes: string[]; initial?: EntryFields; entryId?: number;
}) {
  const [f, setF] = useState<EntryFields>(initial ?? emptyEntry());
  const [msg, setMsg] = useState<string>('');
  const [issues, setIssues] = useState<Issue[]>([]);
  const [pending, start] = useTransition();
  const router = useRouter();
  const clear = (field: string) => setIssues(p => p.filter(i => i.field !== field));
  const set = <K extends keyof EntryFields>(k: K, v: EntryFields[K]) => { setF(p => ({ ...p, [k]: v })); clear(FIELD_OF[k] ?? k); };
  const months = useMemo(() => monthChoices([initial?.month ?? '', initial?.monthEnd ?? '']), [initial]);
  const thisYear = new Date().getFullYear();
  const years = useMemo(() => { const y = Array.from({ length: 7 }, (_, i) => String(thisYear + i)); if (initial?.year && !y.includes(initial.year)) y.push(initial.year); return y.sort(); }, [initial, thisYear]);
  const others = splitList(f.otherThemes), subs = splitList(f.subthemes), teams = splitList(f.teams), partnerList = splitList(f.partners);
  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter(x => x !== v) : [...list, v]);
  const isOther = f.type === 'Other', hasLoc = f.type === 'Event' || f.type === 'Podcast';
  const themesShown = [f.mainTheme, ...others].filter(Boolean);
  const bad = (k: string) => issues.find(i => i.field === k);
  const cls = (k: string, base = '') => (bad(k) ? `${base} invalid`.trim() : base);
  const fmsg = (k: string) => bad(k) && <span className="fmsg">{bad(k)!.message}</span>;

  function submit() {
    setMsg(''); setIssues([]);
    start(async () => {
      const res = await saveEntry({ ...f }, entryId);
      if (res.ok) {
        setMsg(res.message ?? 'Submitted.');
        if (entryId) router.refresh(); else setF(emptyEntry());
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const list = res.issues?.length ? res.issues : [{ field: '', message: res.error ?? 'Something went wrong.' }];
      setIssues(list);
      const el = document.getElementById('f-' + list[0].field);
      if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); (el.querySelector('input,select,textarea') as HTMLElement | null)?.focus({ preventScroll: true }); }
    });
  }

  const radio = (k: 'status' | 'organiser' | 'type', values: readonly string[]) => (
    <div className="opts">{values.map(v => <label key={v}><input type="radio" name={k} checked={f[k] === v} onChange={() => set(k, v)} /> {v}</label>)}</div>
  );

  return (
    <div className="f">
      {msg && <div className="ok">{msg}</div>}

      <h3>When <span className="hint">(fill only the most precise one you know)</span></h3>
      <div id="f-date" className={cls('date', 'blk')}>
        <div className="row">
          <label>Exact date<input type="date" value={f.exact} onChange={e => set('exact', e.target.value)} /></label>
          {(f.type === 'Event' || f.type === 'Other' || !f.type) && <label>End date <span className="hint">(event on several days)</span><input type="date" value={f.exactEnd} onChange={e => set('exactEnd', e.target.value)} /></label>}
        </div>
        <div className="row">
          <label>Month <span className="hint">(if the exact date is not known)</span>
            <select value={f.month} onChange={e => set('month', e.target.value)}><option value="">— none —</option>{months.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}</select></label>
          <label>Until month <span className="hint">(between several months)</span>
            <select value={f.monthEnd} onChange={e => set('monthEnd', e.target.value)}><option value="">— none —</option>{months.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}</select></label>
          <label>Year <span className="hint">(if not even the month is known)</span>
            <select value={f.year} onChange={e => set('year', e.target.value)}><option value="">— none —</option>{years.map(y => <option key={y}>{y}</option>)}</select></label>
        </div>
        {fmsg('date')}
      </div>
      <div className="row">
        <div id="f-status" className={cls('status', 'blk')}><b>Date status *</b>{radio('status', ['Confirmed', 'TBC'])}{fmsg('status')}</div>
        <label>Date notes <span className="hint">(e.g. “end of the month”, “week 49”)</span><input value={f.dateNote} onChange={e => set('dateNote', e.target.value)} /></label>
      </div>

      <h3>What</h3>
      <div id="f-type" className={cls('type', 'blk')}><b>Type *</b>{radio('type', TYPES)}{fmsg('type')}</div>
      <div className="row">
        {f.type === 'Publication' && <label id="f-subtype" className={cls('subtype')}>Publication type *<select value={f.subtype} onChange={e => set('subtype', e.target.value)}>
          <option value="">— choose —</option>{[...pubTypes, ...(f.subtype && !pubTypes.includes(f.subtype) ? [f.subtype] : [])].map(t => <option key={t}>{t}</option>)}</select>{fmsg('subtype')}</label>}
        {f.type === 'Event' && <label id="f-subtype" className={cls('subtype')}>Event type *<select value={f.subtype} onChange={e => set('subtype', e.target.value)}>
          <option value="">— choose —</option>{[...eventTypes, ...(f.subtype && !eventTypes.includes(f.subtype) ? [f.subtype] : [])].map(t => <option key={t}>{t}</option>)}</select>{fmsg('subtype')}</label>}
        {hasLoc && <label id="f-location" className={cls('location')}>Location * <span className="hint">{f.type === 'Podcast' ? '(studio, city, “Online” or “TBC”)' : '(city, venue, “Online” or “TBC”)'}</span>
          <input value={f.location} onChange={e => set('location', e.target.value)} />{fmsg('location')}</label>}
      </div>
      <div id="f-organiser" className={cls('organiser', 'blk')}><b>Lead organiser *</b>{radio('organiser', ORGANISERS)}{fmsg('organiser')}</div>
      <label className="inline"><input type="checkbox" checked={f.tentative} onChange={e => set('tentative', e.target.checked)} /> ❓ TBC: not confirmed yet <span className="hint">(in preparation, it may not happen)</span></label>
      <label id="f-title" className={cls('title')}>Title *<input value={f.title} onChange={e => set('title', e.target.value)} />{fmsg('title')}</label>
      <label>Description<textarea value={f.description} onChange={e => set('description', e.target.value)} /></label>
      <label>Hook<textarea value={f.hook} onChange={e => set('hook', e.target.value)} /></label>
      <label>Note to comms<textarea value={f.comms} onChange={e => set('comms', e.target.value)} /></label>

      <h3>Themes</h3>
      <label id="f-mainTheme" className={cls('mainTheme')}>Main theme {isOther ? <span className="hint">(optional for “Other”)</span> : '*'}
        <select value={f.mainTheme} onChange={e => { setF(p => ({ ...p, mainTheme: e.target.value, otherThemes: splitList(p.otherThemes).filter(x => x !== e.target.value).join(', ') })); clear('mainTheme'); }}>
          <option value="">— choose —</option>{Object.keys(THEMES).map(t => <option key={t}>{t}</option>)}</select>{fmsg('mainTheme')}</label>
      <div><b>Other theme(s)</b> <span className="hint">(optional)</span>
        <div className="opts">{Object.keys(THEMES).filter(t => t !== f.mainTheme).map(t => (
          <label key={t}><input type="checkbox" checked={others.includes(t)} onChange={() => set('otherThemes', toggle(others, t).join(', '))} />
            <span className="dot" style={{ background: themeColor(t) }} /> {t}</label>))}</div></div>
      <div><b>Subtheme(s)</b> <span className="hint">(optional)</span>
        {!themesShown.length && <div className="hint">Choose a main theme to see its subthemes.</div>}
        {themesShown.map(t => (
          <fieldset key={t} className="subs"><legend style={{ background: themeColor(t), color: textOn(themeColor(t)) }}>{t}</legend>
            <div className="opts">{[...new Set([...(subthemes[t] ?? []), ...subs.filter(x => x.startsWith(t + ' › ')).map(x => x.slice(t.length + 3))])].map(s => { const v = `${t} › ${s}`; return (
              <label key={v}><input type="checkbox" checked={subs.includes(v)} onChange={() => set('subthemes', toggle(subs, v).join(', '))} /> {s}</label>); })}</div></fieldset>))}</div>

      <h3>Who</h3>
      <div><b>Partners</b> <span className="hint">(pick from the list, or type a new one and press Enter)</span>
        <MultiPick options={partners} value={partnerList} onChange={v => set('partners', v.join(', '))} allowNew missingLabel="" placeholder="Type to search or add a partner…" /></div>
      <div id="f-teams" className={cls('teams', 'blk')}><b>Team(s) {isOther ? <span className="hint">(optional for “Other”)</span> : '*'}</b>
        {!people.length && <div className="hint">Nobody is active yet: someone from the comms team must add people in the People tab.</div>}
        <MultiPick options={people} value={teams} onChange={v => set('teams', v.join(', '))} hints={hints} searchExtra={initials} groups={groups} portfolios={portfolios} placeholder="Type a name or initials…" />
        {fmsg('teams')}</div>
      <label>Additional notes<textarea value={f.notes} onChange={e => set('notes', e.target.value)} /></label>

      <div><button className="go" type="button" disabled={pending} onClick={submit}>{pending ? 'Sending…' : 'Submit'}</button></div>
      {issues.length > 0 && <div className="err" role="alert"><b>{issues.length === 1 ? 'One thing needs your attention:' : `${issues.length} things need your attention:`}</b>
        <ul>{issues.map((i, k) => <li key={k}>{i.message}</li>)}</ul></div>}
    </div>
  );
}
