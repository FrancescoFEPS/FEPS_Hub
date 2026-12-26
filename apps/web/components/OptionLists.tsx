import Link from 'next/link';
import { listOptions, type OptionKind } from '@feps/db';
import { db } from '@/lib/db';
import { addOptionForm } from '@/app/actions';
import { OptionRow } from './OptionRow';
import { SubthemeLists } from './SubthemeLists';

/** Editable lists (pages of the validators): one tab per list, the add box above the values. Server component. */
export async function OptionLists({ title, intro, kinds, base, current }: { title: string; intro: string; kinds: [OptionKind, string][]; base: string; current?: string }) {
  const rows = await listOptions(db);
  const [kind, label] = kinds.find(k => k[0] === current) ?? kinds[0];
  const mine = rows.filter(r => r.kind === kind);
  return (
    <>
      <h2>{title}</h2>
      <p className="lead">{intro}</p>
      <div className="tabs">{kinds.map(([k, l]) => <Link key={k} href={`${base}?list=${k}`} className={k === kind ? 'on' : ''}>{l}<span className="count n">{rows.filter(r => r.kind === k).length}</span></Link>)}</div>
      {kind === 'subtheme' ? <SubthemeLists rows={mine} /> : <>
      <form action={addOptionForm} className="addline">
        <input type="hidden" name="kind" value={kind} />
        <input name="value" placeholder={`New value for “${label}”`} required />
        <button className="go" type="submit">Add</button>
      </form>
      <div className="rows" style={{ marginTop: 14 }}>{mine.map(r => <OptionRow key={r.id} id={r.id} value={r.value} active={r.active} />)}
        {!mine.length && <div className="rowline hint">Nothing yet.</div>}</div>
      </>}
    </>
  );
}
