import { notFound } from 'next/navigation';
import { listCountedItems, listManualItems } from '@feps/db';
import { me } from '@feps/auth';
import { db } from '@/lib/db';
import { ManualDelete, ManualForm } from '@/components/ManualItems';

export const dynamic = 'force-dynamic';

export default async function Manual() {
  const u = await me();
  if (!u.admin) notFound();
  const [rows, pubs] = await Promise.all([listManualItems(db), listCountedItems(db, 'publication')]);
  const types = [...new Set(['Book', 'Policy Brief', 'Policy Study', ...pubs.map(p => p.type).filter(Boolean)])].sort((a, b) => a.localeCompare(b));
  return (
    <>
      <h2>Manual entries</h2>
      <p className="lead">For what the scan cannot do alone: a page that holds <b>several publications or events</b> (the scan reads such a page as one row), or a page it cannot read. These entries count in the statistics like the others and are never changed by a scan.</p>
      <h3>Add a publication or an event</h3>
      <ManualForm types={types} />
      <h3>{rows.length} manual entr{rows.length === 1 ? 'y' : 'ies'}</h3>
      <div className="twrap"><table className="tbl"><thead><tr><th>Date</th><th>Kind</th><th>Title</th><th>Type</th><th>Main theme</th><th>Location</th><th>Network</th><th>Notes</th><th /></tr></thead>
        <tbody>{rows.map(r => <tr key={r.id}><td style={{ whiteSpace: 'nowrap' }}>{r.date}{r.endDate ? ` → ${r.endDate}` : ''}</td><td>{r.kind}</td>
          <td className="strong">{r.link.startsWith('http') ? <a href={r.link.replace(/#.*$/, '')} target="_blank" rel="noreferrer">{r.title}</a> : r.title}</td>
          <td>{r.type}</td><td>{r.mainTheme}</td><td>{r.location}</td><td>{r.network}</td><td>{r.notes}</td><td><ManualDelete id={r.id} title={r.title} /></td></tr>)}
          {!rows.length && <tr><td colSpan={9} className="hint">None yet.</td></tr>}</tbody></table></div>
    </>
  );
}
