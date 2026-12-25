'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { discoverAction, scanBatchAction } from '@/app/stats/actions';

const DAY = 24 * 3600 * 1000, MIN_GAP = 10 * 60 * 1000;
let running = false, lastRun = 0; // shared by the pages of the section: one update at a time
const KINDS = [['publication', 'publications'], ['event', 'events']] as const;

/**
 * Keeps the database up to date without any click: when an admin opens the Statistics section, it looks for new pages
 * (at most once a day per kind, and always when nothing is stored yet) and reads every page that is waiting, batch after batch.
 */
export function AutoScan({ hasItems }: { hasItems: Record<string, boolean> }) {
  const [msg, setMsg] = useState(''), [errors, setErrors] = useState<string[]>([]), [busy, setBusy] = useState(false);
  const router = useRouter();
  useEffect(() => {
    if (running || Date.now() - lastRun < MIN_GAP) return;
    running = true; setBusy(true);
    (async () => {
      let changed = false; const errs: string[] = [];
      for (const [kind, label] of KINDS) {
        let last = 0;
        try { last = Number(localStorage.getItem('stats-discovery-' + kind) ?? 0); } catch { /* private mode */ }
        if (!hasItems[kind] || Date.now() - last > DAY) {
          setMsg(`Looking for new ${label} on feps-europe.eu…`);
          const d = await discoverAction(kind).catch(() => ({ ok: false, message: 'the server did not answer (is it restarting?)' }));
          if (d.ok) { changed = true; try { localStorage.setItem('stats-discovery-' + kind, String(Date.now())); } catch { /* ignore */ } }
          else errs.push(`${label}: ${d.message}`);
        }
        for (let i = 0; i < 300; i++) {
          const r = await scanBatchAction(kind).catch(() => ({ ok: false, message: 'the server did not answer (is it restarting?)', processed: 0, remaining: 0 }));
          if (!r.ok) { errs.push(`${label}: ${r.message}`); break; }
          if (r.processed) changed = true;
          if (!r.remaining) break;
          setMsg(`Reading ${label}: ${r.remaining} page(s) left…`);
        }
      }
      running = false; lastRun = Date.now(); setBusy(false); setMsg(''); setErrors(errs);
      if (changed) router.refresh();
    })();
  }, [hasItems, router]);
  if (!busy && !errors.length) return null;
  return busy
    ? <div className="ok" role="status">⟳ {msg || 'Updating from feps-europe.eu…'} You can keep using the page.</div>
    : <div className="err" role="alert"><b>The automatic update met a problem:</b><ul>{errors.map((e, i) => <li key={i}>{e}</li>)}</ul>Open “Scan” for the details.</div>;
}
