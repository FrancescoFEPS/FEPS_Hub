import { listOptions, type OptionKind } from '@feps/db';
import { db } from '@/lib/db';
import { addOptionForm } from '@/app/actions';
import { OptionRow } from './OptionRow';

/** Editable lists (pages of the validators). Server component. */
export async function OptionLists({ title, intro, kinds }: { title: string; intro: string; kinds: [OptionKind, string][] }) {
  const rows = await listOptions(db);
  return (
    <>
      <h2>{title}</h2>
      <p className="lead">{intro}</p>
      {kinds.map(([kind, label]) => {
        const mine = rows.filter(r => r.kind === kind);
        return (
          <section key={kind} className="block">
            <h3>{label} <span className="hint">· {mine.length}</span></h3>
            <div className="rows">{mine.map(r => <OptionRow key={r.id} id={r.id} value={r.value} active={r.active} />)}
              {!mine.length && <div className="rowline hint">Nothing yet.</div>}</div>
            <form action={addOptionForm} className="addline">
              <input type="hidden" name="kind" value={kind} />
              <input name="value" placeholder="New value" required />
              <button className="go" type="submit">Add</button>
            </form>
          </section>);
      })}
    </>
  );
}
