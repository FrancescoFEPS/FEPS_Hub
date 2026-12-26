import Link from 'next/link';
import { addStatsSubThemes, isSubItem, pageKey } from '@feps/core';
import { notFound } from 'next/navigation';
import { getStatsItem, listAllItems, subthemeMap } from '@feps/db';
import { me } from '@feps/auth';
import { db } from '@/lib/db';
import { stamp } from '@/lib/entries';
import { SubItems } from '@/components/SubItems';
import { ItemEditForm } from '@/components/ItemEditForm';
import { ThemePills } from '@/components/ThemePills';

export const dynamic = 'force-dynamic';
const cards = (s: string) => s.split('\n').filter(Boolean).map(l => { const [title, url] = l.split('\t'); return { title: title || url || '', url: url || '' }; });

export default async function EditItem({ params }: { params: Promise<{ id: string }> }) {
  const u = await me();
  if (!u.admin) notFound();
  const id = Number((await params).id);
  const it = Number.isInteger(id) ? await getStatsItem(db, id) : null;
  if (!it) notFound();
  const all = await listAllItems(db);
  const subthemes = await subthemeMap(db);
  addStatsSubThemes(subthemes);
  const types = [...new Set([...(it.kind === 'publication' ? ['Book', 'Policy Brief', 'Policy Study', 'Other Publication'] : []), ...all.filter(r => r.kind === it.kind).map(r => r.type).filter(Boolean)])].sort();
  const holdsDocs = it.kind === 'publication' && it.status !== 'manual' && it.link.startsWith('http');
  const pdfOf = (link: string) => { try { const p = decodeURIComponent(link.split('#manual-')[1] ?? ''); return /^https?:/i.test(p) ? p : ''; } catch { return ''; } };
  const subs = all.filter(r => r.kind === it.kind && isSubItem(r) && pageKey(r.link) === pageKey(it.link)).map(r => ({ id: r.id, title: r.title, date: r.date, people: r.people, pdf: pdfOf(r.link), type: r.type }));
  const parent = isSubItem(it) ? all.find(r => r.kind === it.kind && r.status !== 'manual' && pageKey(r.link) === pageKey(it.link)) : undefined;
  const related = [['Related events', cards(it.relatedEvents)], ['Related publications', cards(it.relatedPublications)]] as const;
  return (
    <>
      <p><Link href={`/stats/items/${it.kind === 'event' ? 'events' : 'publications'}`} className="editlink">← {it.kind === 'event' ? 'Event' : 'Publication'} scans</Link></p>
      <h2>{it.title || it.link}</h2>
      {isSubItem(it) && <p><span className="badge">↳ Sub-{it.kind}</span>{parent && <> of <Link href={`/stats/items/${parent.id}`} className="editlink">{parent.title || parent.link}</Link></>}</p>}
      <div className="card">
        <div className="meta">{it.kind} · status <b>{it.status}</b>{it.scannedAt ? ` · read ${stamp(it.scannedAt)}` : ''}{it.link.startsWith('http') && <> · <a href={it.link.replace(/#.*$/, '')} target="_blank" rel="noreferrer">open the page</a></>}</div>
        {it.error && <div className="fmsg">{it.error}</div>}
        <ThemePills main={it.mainTheme} others={it.otherThemes} />
        {related.filter(r => r[1].length).map(([label, list]) => <details key={label}><summary>{label} ({list.length})</summary><ul>{list.map((c, i) => <li key={i}>{c.url ? <a href={c.url} target="_blank" rel="noreferrer">{c.title || c.url}</a> : c.title}</li>)}</ul></details>)}
      </div>
      <ItemEditForm subthemes={subthemes} key={`${it.id}-${it.scannedAt?.getTime() ?? 0}-${it.status}`} types={types}
        item={{ id: it.id, kind: it.kind, status: it.status, title: it.title, subtitle: it.subtitle, date: it.date, endDate: it.endDate, mainTheme: it.mainTheme, otherThemes: it.otherThemes, type: it.type, location: it.location, locationGroup: it.locationGroup, people: it.people, network: it.network, notes: it.notes }} />
      {holdsDocs && <SubItems id={it.id} date={it.date} subs={subs} types={types} pageType={it.type} />}
    </>
  );
}
