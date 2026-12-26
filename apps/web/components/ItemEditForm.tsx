'use client';
import { useActionState, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { EVENT_TYPE_NAMES, STATS_MAIN_THEMES, STATS_SUB_THEMES, splitList } from '@feps/core';
import { rescanItemAction, updateItemAction } from '@/app/stats/actions';
import { MultiPick } from './MultiPick';

const ALL_THEMES = [...new Set([...STATS_MAIN_THEMES, ...Object.values(STATS_SUB_THEMES).flat()])];

export type EditItem = { id: number; kind: string; status: string; title: string; subtitle: string; date: string; endDate: string; mainTheme: string; otherThemes: string; type: string; location: string; locationGroup: string; people: string; network: string; notes: string };

/** Correct a row: what is saved is kept as typed (a new scan does not overwrite it). */
export function ItemEditForm({ item, types, subthemes }: { item: EditItem; types: string[]; subthemes: Record<string, string[]> }) {
  const allThemes = [...new Set([...ALL_THEMES, ...Object.values(subthemes).flat()])];
  const [state, action, pending] = useActionState(updateItemAction, null);
  const [others, setOthers] = useState<string[]>(splitList(item.otherThemes.replace(/, /g, ', ')));
  const [rescanMsg, setRescanMsg] = useState<string>('');
  const [busy, start] = useTransition();
  const router = useRouter();
  const ev = item.kind === 'event';
  const typeOptions = ev ? ['', ...EVENT_TYPE_NAMES, ...(item.type && !EVENT_TYPE_NAMES.includes(item.type) ? [item.type] : [])] : ['', ...new Set([...types, ...(item.type ? [item.type] : [])])];
  return (
    <form action={action} className="f">
      {state && <div className={state.ok ? 'ok' : 'err'} role="status">{state.message}</div>}
      <input type="hidden" name="id" value={item.id} />
      <input type="hidden" name="otherThemes" value={others.join(', ')} />
      <label>Title *<input name="title" defaultValue={item.title} required /></label>
      <label>Subtitle<input name="subtitle" defaultValue={item.subtitle} /></label>
      <div className="row">
        <label>{ev ? 'Start date' : 'Date'}<input name="date" type="date" defaultValue={item.date} /></label>
        {ev && <label>End date<input name="endDate" type="date" defaultValue={item.endDate} /></label>}
        <label>{ev ? 'Type' : 'Type of publication'}<select name="type" defaultValue={item.type}>{typeOptions.map(t => <option key={t} value={t}>{t || (ev ? '— none (counted as a public event) —' : '— none —')}</option>)}</select></label>
      </div>
      <div className="row">
        <label>Main theme<select name="mainTheme" defaultValue={item.mainTheme}><option value="">— not determined —</option>
          {[...STATS_MAIN_THEMES, ...(item.mainTheme && !STATS_MAIN_THEMES.includes(item.mainTheme) ? [item.mainTheme] : [])].map(t => <option key={t}>{t}</option>)}</select></label>
      </div>
      <div><b>Other themes and sub-themes</b> <span className="hint">(pick from the list, or type one and press Enter)</span>
        <MultiPick options={allThemes} value={others} onChange={setOthers} allowNew missingLabel="" placeholder="Type to search a theme or a sub-theme…" /></div>
      {ev && <label>Location <span className="hint">(the location group is worked out from it{item.locationGroup ? `: now “${item.locationGroup}”` : ''})</span><input name="location" defaultValue={item.location} /></label>}
      <label>{ev ? 'Speakers' : 'Authors'} <span className="hint">(names separated by commas)</span><input name="people" defaultValue={item.people} /></label>
      <label>Network <span className="hint">(names separated by commas)</span><input name="network" defaultValue={item.network} /></label>
      <label>Notes<textarea name="notes" defaultValue={item.notes} /></label>
      <div className="row" style={{ flex: 'none' }}>
        <button className="go" type="submit" disabled={pending}>{pending ? 'Saving…' : 'Save'}</button>
        {item.status !== 'manual' && <button type="button" disabled={busy} onClick={() => start(async () => { const r = await rescanItemAction(item.id); setRescanMsg(r.message); router.refresh(); })}>Read the page again (forgets the corrections)</button>}
      </div>
      {rescanMsg && <div className="hint">{rescanMsg}</div>}
    </form>
  );
}
