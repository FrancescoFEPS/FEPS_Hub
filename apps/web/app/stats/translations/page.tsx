import { notFound } from 'next/navigation';
import { listCountedItems, listTranslations } from '@feps/db';
import { me } from '@feps/auth';
import { db } from '@/lib/db';
import { TranslationDelete, TranslationForm } from '@/components/TranslationsAdmin';

export const dynamic = 'force-dynamic';
const LANGUAGES = ['English', 'French', 'German', 'Spanish', 'Italian', 'Portuguese', 'Dutch', 'Polish', 'Romanian', 'Greek', 'Swedish', 'Czech', 'Bulgarian', 'Hungarian', 'Ukrainian', 'Arabic'];

export default async function Translations() {
  const u = await me();
  if (!u.admin) notFound();
  const [rows, pubs] = await Promise.all([listTranslations(db), listCountedItems(db, 'publication')]);
  return (
    <>
      <h2>Translations</h2>
      <p className="lead">Typed by hand (there is no page to scan). They are counted in the publication statistics from 2022, apart from the normal publications, and not in the themes or the networks.</p>
      <h3>Add a translation</h3>
      <TranslationForm languages={LANGUAGES} publications={[...new Set(pubs.map(p => p.title).filter(Boolean))]} />
      <h3>{rows.length} translation{rows.length === 1 ? '' : 's'}</h3>
      <div className="twrap"><table className="tbl"><thead><tr><th>Date</th><th>Title</th><th>Language</th><th>Original publication</th><th>Notes</th><th /></tr></thead>
        <tbody>{rows.map(r => <tr key={r.id}><td style={{ whiteSpace: 'nowrap' }}>{r.date}</td>
          <td className="strong">{r.link ? <a href={r.link} target="_blank" rel="noreferrer">{r.title}</a> : r.title}</td><td>{r.language}</td>
          <td>{r.originalLink ? <a href={r.originalLink} target="_blank" rel="noreferrer">{r.originalTitle || r.originalLink}</a> : r.originalTitle}</td><td>{r.notes}</td>
          <td><TranslationDelete id={r.id} title={r.title} /></td></tr>)}
          {!rows.length && <tr><td colSpan={6} className="hint">None yet.</td></tr>}</tbody></table></div>
    </>
  );
}
