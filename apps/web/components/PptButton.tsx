'use client';
import { useState } from 'react';
import type { Deck } from '@feps/core';

/** Builds the PowerPoint in the browser and downloads it. The background (with the logo) is public/ppt-background.png when it exists. */
export function PptButton({ deck, fileName }: { deck: Deck; fileName: string }) {
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  async function go() {
    setBusy(true); setMsg('');
    try {
      const { buildPptx } = await import('@/lib/pptx');
      let bg: string | undefined;
      try {
        const r = await fetch('/ppt-background.png');
        if (r.ok && (r.headers.get('content-type') ?? '').startsWith('image/')) {
          const blob = await r.blob();
          bg = await new Promise<string>((ok, ko) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result).replace(/^data:/, '')); fr.onerror = () => ko(new Error('background')); fr.readAsDataURL(blob); });
        }
      } catch { /* no background image: white slides */ }
      const pptx = await buildPptx(deck, bg);
      await pptx.writeFile({ fileName });
      setMsg(bg ? 'Downloaded.' : 'Downloaded (without the background image: see public/ppt-background.png).');
    } catch (e) { setMsg('The PowerPoint could not be built: ' + (e instanceof Error ? e.message : String(e))); }
    finally { setBusy(false); }
  }
  return <div className="delwrap"><button className="go" type="button" disabled={busy} onClick={go}>{busy ? 'Building…' : '⬇ PowerPoint'}</button>{msg && <div className="hint">{msg}</div>}</div>;
}
