import { notFound } from 'next/navigation';
import { isSubItem, pageKey, subCounts } from '@feps/core';
import { listAllItems, listItemsByStatus, listRecentScans, statsCounts } from '@feps/db';
import { me } from '@feps/auth';
import { db } from '@/lib/db';
import { stamp } from '@/lib/entries';
import { ScanPanel } from '@/components/ScanPanel';

export const dynamic = 'force-dynamic';

export default async function StatsScan() {
  const u = await me();
  if (!u.admin) notFound();
  const [counts, errors, recent] = await Promise.all([statsCounts(db), listItemsByStatus(db, ['error'], 50), listRecentScans(db, 25)]);
  const all = await listAllItems(db);
  const replaced = (kind: string) => { const mine = all.filter(r => r.kind === kind), subs = subCounts(mine); return mine.filter(r => !isSubItem(r) && ['ok', 'edited', 'manual'].includes(r.status) && subs[pageKey(r.link)]).length; };
  return (
    <>
      <h2>Statistics: scan of the website</h2>
      <p className="lead">The publications and past events of feps-europe.eu are read <b>automatically once a day</b>, early in the morning. The buttons below are only needed to force an update, to catch up with many waiting pages or to read one address. Upcoming events are left out until they are over. Only admins see this section.</p>
      <ScanPanel counts={counts} replaced={{ publication: replaced('publication'), event: replaced('event') }} />
      {errors.length > 0 && <><h3>Pages in error ({errors.length})</h3><div className="rows">{errors.map(r => <div key={r.id} className="rowline"><a href={r.link} target="_blank" rel="noreferrer">{r.link}</a><span className="fmsg">{r.error}</span></div>)}</div></>}
      <h3>Last pages read</h3>
      <div className="twrap"><table className="tbl"><thead><tr><th>Read</th><th>Kind</th><th>Title</th><th>Date</th><th>Main theme</th><th>Type</th><th>Location</th><th>Status</th></tr></thead>
        <tbody>{recent.map(r => <tr key={r.id}><td style={{ whiteSpace: 'nowrap' }}>{stamp(r.scannedAt)}</td><td>{r.kind}</td><td className="strong"><a href={r.link} target="_blank" rel="noreferrer">{r.title || r.link}</a></td><td>{r.date}</td><td>{r.mainTheme}</td><td>{r.type}</td><td>{r.location}</td><td>{r.status}</td></tr>)}
          {!recent.length && <tr><td colSpan={8} className="hint">Nothing scanned yet.</td></tr>}</tbody></table></div>
    </>
  );
}
