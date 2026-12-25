'use client';
import { useState } from 'react';
import { compareWithSheet } from '@feps/core';

/** Paste the rows of the Google Sheet: shows which pages make the totals differ. Nothing is saved. */
export function SheetCompare({ rows, kind }: { rows: { link: string; status: string; title: string; date: string }[]; kind: 'publication' | 'event' }) {
  const [text, setText] = useState('');
  const r = text.trim() ? compareWithSheet(text, rows, kind) : null;
  return (
    <details>
      <summary>Compare with the Google Sheet</summary>
      <div className="f">
        <label>Paste the column of page addresses of the Sheet (from 2022)<textarea value={text} onChange={e => setText(e.target.value)} placeholder={`https://feps-europe.eu/${kind}/…`} /></label>
        {r && <div className="hint">{r.sheetRows} address(es) read in what you pasted · {r.siteRows} counted on the site with a page address · {r.differences.length} difference(s)</div>}
        {r && r.differences.length > 0 && <div className="twrap"><table className="tbl">
          <thead><tr><th>Page</th><th>In the Sheet</th><th>On the site</th><th>Why</th></tr></thead>
          <tbody>{r.differences.map(d => <tr key={d.link}><td className="strong"><a href={d.link} target="_blank" rel="noreferrer">{d.title || d.link}</a></td><td>{d.sheet}</td><td>{d.site}</td><td>{d.why}</td></tr>)}</tbody>
        </table></div>}
      </div>
    </details>
  );
}
