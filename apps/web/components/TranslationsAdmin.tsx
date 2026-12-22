'use client';
import { useActionState, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { addTranslationAction, deleteTranslationAction } from '@/app/stats/actions';

export function TranslationForm({ languages, publications }: { languages: string[]; publications: string[] }) {
  const [state, action, pending] = useActionState(addTranslationAction, null);
  return (
    <form action={action} className="f" key={state?.ok ? state.message : 'form'}>
      {state && <div className={state.ok ? 'ok' : 'err'} role="status">{state.message}</div>}
      <label>Title *<input name="title" required /></label>
      <div className="row">
        <label>Language<select name="language" defaultValue=""><option value="">— choose —</option>{languages.map(l => <option key={l}>{l}</option>)}</select></label>
        <label>Date<input name="date" type="date" /></label>
      </div>
      <label>Link <span className="hint">(optional)</span><input name="link" placeholder="https://…" /></label>
      <label>Original publication <span className="hint">(its title, or paste its link)</span><input name="original" list="tr-pubs" /></label>
      <label>Notes<textarea name="notes" /></label>
      <datalist id="tr-pubs">{publications.map((p, i) => <option key={i} value={p} />)}</datalist>
      <div><button className="go" type="submit" disabled={pending}>{pending ? 'Adding…' : 'Add the translation'}</button></div>
    </form>
  );
}

export function TranslationDelete({ id, title }: { id: number; title: string }) {
  const [err, setErr] = useState('');
  const [pending, start] = useTransition();
  const router = useRouter();
  return <>{err && <span className="fmsg">{err}</span>}<button className="no" type="button" disabled={pending}
    onClick={() => { if (window.confirm(`Delete “${title}”?`)) start(async () => { const r = await deleteTranslationAction(id); if (r.ok) router.refresh(); else setErr(r.message); }); }}>Delete</button></>;
}
