import type { Count, Expected, PerYear, Stats } from '@feps/core';
import { STATS_FIRST_YEAR, TRANSLATIONS } from '@feps/core';
import { themeColor } from '@/lib/ui';

const TRANS = '#e07b00';
const EXPECTED = '#9fb3bd';
const MAIN_COLOR = '#4285f4';
const pct = (n: number, total: number) => (total ? `${Math.round((n / total) * 1000) / 10}%` : '');

function Bars({ rows }: { rows: { name: string; count: number; color?: string }[] }) {
  const max = Math.max(1, ...rows.map(r => r.count));
  return <div className="bars">{rows.map(r => <div className="bar" key={r.name}><span className="bl">{r.name}</span><span className="bt"><i style={{ width: `${(r.count / max) * 100}%`, background: r.color ?? MAIN_COLOR }} /></span><span className="bn">{r.count}</span></div>)}</div>;
}
function Heat({ rows, years, data, colors }: { rows: string[]; years: number[]; data: PerYear; colors?: (r: string) => string | undefined }) {
  const max = Math.max(1, ...rows.flatMap(r => years.map(y => data[r]?.[y] ?? 0)));
  return (
    <div className="twrap"><table className="tbl"><thead><tr><th>&nbsp;</th>{years.map(y => <th key={y}>{y}</th>)}<th>Total</th></tr></thead>
      <tbody>{rows.map(r => { const total = years.reduce((s, y) => s + (data[r]?.[y] ?? 0), 0); return (
        <tr key={r}><td className="strong" style={colors?.(r) ? { borderLeft: `4px solid ${colors(r)}` } : undefined}>{r}</td>
          {years.map(y => { const v = data[r]?.[y] ?? 0; return <td key={y} style={{ background: v ? `rgba(186,9,9,${0.12 + (v / max) * 0.55})` : undefined, textAlign: 'center' }}>{v || ''}</td>; })}
          <td style={{ textAlign: 'center', fontWeight: 600 }}>{total}</td></tr>); })}</tbody></table></div>
  );
}
export const H = ({ children }: { children: React.ReactNode }) => <h3>{children}</h3>;
export const Table = ({ head, rows }: { head: string[]; rows: (string | number)[][] }) => (
  <div className="twrap"><table className="tbl"><thead><tr>{head.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className={j === 0 ? 'strong' : ''} style={j ? { textAlign: 'center' } : undefined}>{c}</td>)}</tr>)}</tbody></table></div>
);
const withColor = (cs: Count[]) => cs.map(c => ({ ...c, color: themeColor(c.name) }));

/** The statistics of the Google Sheet dashboards (from 2022), for publications or events. */
export function StatsView({ s, expected }: { s: Stats; expected: Expected }) {
  const ev = s.kind === 'events', done = ev ? 'Already held' : 'Already published', noun = ev ? 'Events' : 'Publications';
  const hasExp = expected.total > 0, ey = expected.year;
  const ys = [...s.years];
  if (hasExp) { if (!ys.length) ys.push(ey); while (ys[ys.length - 1] < ey) ys.push(ys[ys.length - 1] + 1); }
  const last = ys[ys.length - 1], prev = ys[ys.length - 2];
  const exp = (y: number) => (hasExp && y === ey ? expected.total : 0);
  const yearTotal = (y: number) => (s.perYear[y] ?? 0) + (s.translationsPerYear[y] ?? 0) + exp(y);
  const tot = s.dated + s.translations;
  if (!s.total && !s.translations && !hasExp) return <p className="hint">Nothing to show yet: scan the site first (Scan tab).</p>;
  return (
    <>
      <div className="kpis">
        <div className="kpi"><b>{s.dated}</b><span>{done} (with a date)</span></div>
        <div className="kpi"><b>{s.total}</b><span>Total in the statistics (from {STATS_FIRST_YEAR})</span></div>
        {last && <div className="kpi"><b>{s.perYear[last] ?? 0}</b><span>{last}{prev ? ` (${s.perYear[prev] ?? 0} in ${prev})` : ''}</span></div>}
        {!ev && <div className="kpi"><b>{s.translations}</b><span>Translations (typed by hand)</span></div>}
        {s.undated > 0 && <div className="kpi"><b>{s.undated}</b><span>Without a date</span></div>}
      </div>

      <H>{noun} per year</H>
      <p className="hint">Rows dated before {STATS_FIRST_YEAR} are not counted. The current year only counts what is already {ev ? 'held' : 'published'}, plus the expected items of the Master Calendar (grey).{!ev && ' Translations are shown in orange.'}</p>
      <div className="bars">{ys.map(y => { const max = Math.max(1, ...ys.map(yearTotal)); return (
        <div className="bar" key={y}><span className="bl">{y}</span><span className="bt"><i style={{ width: `${((s.perYear[y] ?? 0) / max) * 100}%`, background: MAIN_COLOR }} /><i style={{ width: `${((s.translationsPerYear[y] ?? 0) / max) * 100}%`, background: TRANS }} /><i style={{ width: `${(exp(y) / max) * 100}%`, background: EXPECTED }} /></span><span className="bn">{yearTotal(y)}</span></div>); })}</div>
      <Table head={['Year', done, ...(ev ? [] : ['Translations']), ...(hasExp ? ['Expected'] : []), 'Total']}
        rows={[...ys.map(y => [String(y), s.perYear[y] ?? 0, ...(ev ? [] : [s.translationsPerYear[y] ?? 0]), ...(hasExp ? [exp(y) || ''] : []), yearTotal(y)]),
          ['Total', s.dated, ...(ev ? [] : [s.translations]), ...(hasExp ? [expected.total] : []), tot + expected.total],
          ...(ev && !hasExp ? [] : [['Total (original only)', s.dated, ...(ev ? [] : ['']), ...(hasExp ? [''] : []), s.dated]])]} />

      <H>{noun} by period of the year</H>
      <p className="hint">The current year is incomplete: its September–December figure only counts what is already {ev ? 'held' : 'published'}{hasExp ? ', and the Expected columns add what the Master Calendar still announces' : ''}.</p>
      <Table head={['Year', 'January–August', 'September–December', ...(ev ? [] : ['Translations Jan–Aug', 'Translations Sep–Dec']), ...(hasExp ? ['Expected Jan–Aug', 'Expected Sep–Dec'] : []), 'Total']}
        rows={ys.map(y => { const p = s.period[y] ?? [0, 0], t = s.translationsPeriod[y] ?? [0, 0], e: [number, number] = hasExp && y === ey ? expected.period : [0, 0];
          return [String(y), p[0], p[1], ...(ev ? [] : [t[0], t[1]]), ...(hasExp ? (y === ey ? [e[0], e[1]] : ['', '']) : []), p[0] + p[1] + t[0] + t[1] + e[0] + e[1]]; })} />

      {hasExp && <>
        <H>Expected until 31 December {ey}</H>
        <p className="hint">Read from the Master Calendar, nothing is typed here: every {ev ? 'event' : 'publication'} of {ey}, confirmed or not (also when the date is TBC), counts as expected. When a date is past, an item whose date is still TBC stays expected; an item with a confirmed date stops being expected and shows up above once it is on the website.{expected.alreadyOnSite ? ` ${expected.alreadyOnSite} item(s) already on the website with the same title are not counted twice.` : ''}</p>
        <div className="kpis">
          <div className="kpi"><b>{expected.total}</b><span>Expected</span></div>
          <div className="kpi"><b>{expected.period[0]}</b><span>January–August</span></div>
          <div className="kpi"><b>{expected.period[1]}</b><span>September–December</span></div>
          {expected.yearOnly > 0 && <div className="kpi"><b>{expected.yearOnly}</b><span>Only the year is known</span></div>}
        </div>
        <Table head={['Expected by type', 'Count']} rows={expected.byType.map(c => [c.name, c.count])} />
        <details><summary>The {expected.total} expected item(s)</summary>
          <Table head={['Date', 'Title', 'Type', 'Status']} rows={expected.items.map(i => [i.label, i.title, i.type, [i.dateTbc ? 'Date TBC' : 'Date confirmed', i.notConfirmed ? 'not confirmed' : ''].filter(Boolean).join(' · ')])} /></details>
      </>}

      <H>{ev ? 'Events by type' : 'Publications by type'}</H>
      {ev ? <>
        <p className="hint">Three types, counted from {STATS_FIRST_YEAR}: a public event is anything that is not an expert meeting or a training.</p>
        <Bars rows={s.eventTypes} />
        <Table head={['Type', 'Count', 'Share']} rows={s.eventTypes.map(c => [c.name, c.count, pct(c.count, s.eventTypes.reduce((a, b) => a + b.count, 0))])} />
        <H>Event type per year</H>
        <Heat rows={s.eventTypes.map(c => c.name)} years={ys} data={s.eventTypePerYear} />
      </> : <>
        <Bars rows={s.types.map(c => ({ ...c, color: c.name === TRANSLATIONS ? TRANS : undefined }))} />
        <Table head={['Type', 'Count', 'Share']} rows={[...s.types.map(c => [c.name, c.count, pct(c.count, tot)]), ...(s.noType ? [['(no type)', s.noType, pct(s.noType, tot)]] : [])]} />
        <H>Type per year</H>
        <Heat rows={[...s.types.filter(c => c.name !== TRANSLATIONS).map(c => c.name), ...(s.noType ? ['(no type)'] : [])]} years={ys} data={s.typePerYear} />
      </>}

      {ev && <>
        <H>Events by location</H>
        <Bars rows={s.locations} />
        <Table head={['Location', 'Count', 'Share']} rows={s.locations.map(c => [c.name, c.count, pct(c.count, s.total)])} />
        <H>Location per year</H>
        <Heat rows={s.locations.map(c => c.name)} years={ys} data={s.locationPerYear} />
      </>}

      <H>{noun} by main theme</H>
      <p className="hint">Only the main theme counts; a sub-theme counts in its main theme. Other themes are never counted.</p>
      <Bars rows={withColor(s.themes)} />
      <Table head={['Main theme', 'Count', 'Share']} rows={s.themes.map(c => [c.name, c.count, pct(c.count, s.total)])} />
      <H>Main theme per year</H>
      <Heat rows={s.themes.map(c => c.name)} years={ys} data={s.themePerYear} colors={themeColor} />

      <H>Top networks</H>
      <p className="hint">Networks named on the pages (all years in the statistics).</p>
      <Table head={['Network', 'Count']} rows={s.networks.map(c => [c.name, c.count])} />
      <H>Top networks per year</H>
      <Heat rows={s.networksSince} years={ys} data={s.networkPerYear} />
      <H>Networks by main theme</H>
      {Object.entries(s.networksByTheme).filter(([, v]) => v.length).map(([theme, list]) => (
        <div key={theme}><h4 style={{ borderLeft: `4px solid ${themeColor(theme)}`, paddingLeft: 8 }}>{theme}</h4><Table head={['Network', 'Count']} rows={list.map(c => [c.name, c.count])} /></div>))}
    </>
  );
}
