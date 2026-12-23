import type { CSSProperties } from 'react';

export const H = ({ children }: { children: React.ReactNode }) => <h3>{children}</h3>;
/** headColors: colour of a column head; rowColors: colour of the bar at the left of a row (translations are orange, expected grey). */
export const Table = ({ head, rows, headColors, rowColors }: { head: string[]; rows: (string | number)[][]; headColors?: Record<number, string>; rowColors?: Record<number, string> }) => (
  <div className="twrap"><table className="tbl"><thead><tr>{head.map((h, i) => <th key={i} style={headColors?.[i] ? { background: headColors[i], color: '#fff' } : undefined}>{h}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className={j === 0 ? 'strong' : ''} style={{ ...(j ? { textAlign: 'center' } : {}), ...(j === 0 && rowColors?.[i] ? { borderLeft: `4px solid ${rowColors[i]}` } : {}), ...(headColors?.[j] ? { background: headColors[j] + '22' } : {}) } as CSSProperties}>{c}</td>)}</tr>)}</tbody></table></div>
);
