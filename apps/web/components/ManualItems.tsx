'use client';
import { useActionState, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { STATS_MAIN_THEMES } from '@feps/core';
import { addManualItemAction, deleteManualItemAction } from '@/app/stats/actions';

export function ManualForm({ types }: { types: string[] }) {
  const [state, action, pending] = useActionState(addManualItemAction, null);
  const [kind, setKind] = useState('publication');
  return (
    <form action={action} className="f" key={state?.ok ? state.message : 'form'}>
      {state && <div className={state.ok ? 'ok' : 'err'} role="status">{state.message}</div>}
      <div className="opts">{[['publication', 'Publication'], ['event', 'Event']].map(([k, l]) => <label key={k}><input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} /> {l}</label>)}</div>
      <label>Title *<input name="title" required /></label>
      <div className="row">
        <label>{kind === 'event' ? 'Start date *' : 'Date *'}<input name="date" type="date" required /></label>
        {kind === 'event' && <label>End date <span className="hint">(several days)</span><input name="endDate" type="date" /></label>}
      </div>
      <div className="row">
        <label>Type <span className="hint">{kind === 'event' ? '(Public event, Expert meeting, Training)' : '(Policy Brief, Book…)'}</span><input name="type" list={kind === 'event' ? 'mt-events' : 'mt-pubs'} /></label>
        <label>Main theme<select name="mainTheme" defaultValue=""><option value="">— not determined —</option>{STATS_MAIN_THEMES.map(t => <option key={t}>{t}</option>)}</select></label>
      </div>
      {kind === 'event' && <label>Location <span className="hint">(a place or Online)</span><input name="location" /></label>}
      <label>Network <span className="hint">(names separated by commas)</span><input name="network" /></label>
      <label>Page address <span className="hint">(optional: the page that holds several documents)</span><input name="link" placeholder="https://feps-europe.eu/…" /></label>
      <label>Notes<textarea name="notes" /></label>
      <datalist id="mt-pubs">{types.map(t => <option key={t} value={t} />)}</datalist>
      <datalist id="mt-events"><option value="Public event" /><option value="Expert meeting" /><option value="Training" /></datalist>
      <div><button className="go" type="submit" disabled={pending}>{pending ? 'Adding…' : 'Add to the statistics'}</button></div>
    </form>
  );
}

export function ManualDelete({ id, title }: { id: number; title: string }) {
  const [err, setErr] = useState('');
  const [pending, start] = useTransition();
  const router = useRouter();
  return <>{err && <span className="fmsg">{err}</span>}<button className="no" type="button" disabled={pending}
    onClick={() => { if (window.confirm(`Delete “${title}”?`)) start(async () => { const r = await deleteManualItemAction(id); if (r.ok) router.refresh(); else setErr(r.message); }); }}>Delete</button></>;
}
