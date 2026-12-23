import Link from 'next/link';
import { EVENT_TYPE_NAMES, MONTH_ABBR, MONTH_NAMES, STATS_FIRST_YEAR, TRANSLATIONS, type Expected, type PerYear, type Stats } from '@feps/core';
import { EXPECTED_COLOR, LOCATION_COLORS, MONTH_COLORS, QUARTER_COLORS, RED, TRANS_COLOR, TYPE_COLORS, colorFor, themeColor } from '@/lib/ui';
import { ColumnChart, PieChart, type Series, type Slice } from './Charts';
import { H, Table } from './StatsTable';

const pct = (n: number, total: number) => (total ? `${Math.round((n / total) * 1000) / 10}%` : '');
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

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
const Row = ({ children }: { children: React.ReactNode }) => <div className="chartrow">{children}</div>;
const Cap = ({ children }: { children: React.ReactNode }) => <div className="chartcap">{children}</div>;

/** Type (of a publication, or of an event): pies, table and stacked columns per year, with the expected items and the translations. */
function TypeSection({ noun, names, published, perYear, expBy, ys, ey, hasExp, trans, colorOf }: {
  noun: string; names: string[]; published: Record<string, number>; perYear: PerYear; expBy: Record<string, number>; ys: number[]; ey: number; hasExp: boolean;
  trans?: { total: number; perYear: Record<number, number> }; colorOf: (n: string) => string;
}) {
  const exp = (n: string) => (hasExp ? expBy[n] ?? 0 : 0);
  const grand = sum(names.map(n => (published[n] ?? 0) + exp(n))) + (trans?.total ?? 0);
  const slicesAll: Slice[] = names.flatMap(n => [{ label: n, value: published[n] ?? 0, color: colorOf(n) }, { label: `${n} (expected)`, value: exp(n), color: colorOf(n), hatch: true }]);
  if (trans?.total) slicesAll.push({ label: TRANSLATIONS, value: trans.total, color: TRANS_COLOR });
  const cats = [...ys.map(String), ...(hasExp ? [`${ey}\n+ expected`] : [])];
  const series: Series[] = names.flatMap(n => [
    { name: n, color: colorOf(n), values: [...ys.map(y => perYear[n]?.[y] ?? 0), ...(hasExp ? [perYear[n]?.[ey] ?? 0] : [])] },
    ...(hasExp ? [{ name: `${n} (expected)`, color: colorOf(n), hatch: true, values: [...ys.map(() => 0), exp(n)] }] : []),
  ]);
  if (trans) series.push({ name: TRANSLATIONS, color: TRANS_COLOR, values: [...ys.map(y => trans.perYear[y] ?? 0), ...(hasExp ? [trans.perYear[ey] ?? 0] : [])] });
  const colCount = (n: string, y: number) => perYear[n]?.[y] ?? 0;
  const head = ['Type', ...ys.map(String), ...(hasExp ? [`${ey} + expected`] : [])];
  const body: (string | number)[][] = names.map(n => [n, ...ys.map(y => colCount(n, y)), ...(hasExp ? [colCount(n, ey) + exp(n)] : [])]);
  const rowColors: Record<number, string> = Object.fromEntries(names.map((n, i) => [i, colorOf(n)]));
  if (trans) { rowColors[body.length] = TRANS_COLOR; body.push([TRANSLATIONS, ...ys.map(y => trans.perYear[y] ?? 0), ...(hasExp ? [trans.perYear[ey] ?? 0] : [])]); }
  body.push(['Total', ...head.slice(1).map((_, i) => sum(body.map(r => Number(r[i + 1]))))]);
  return (
    <>
      <H>{noun} by type</H>
      <Row>
        <div><Cap>Already {noun === 'Events' ? 'held' : 'published'}</Cap><PieChart slices={names.map(n => ({ label: n, value: published[n] ?? 0, color: colorOf(n) }))} /></div>
        {(hasExp || trans) && <div><Cap>With the expected{trans ? ' and the translations' : ''} (hatched = expected)</Cap><PieChart slices={slicesAll} /></div>}
      </Row>
      <Table head={['Type', noun === 'Events' ? 'Already held' : 'Already published', ...(hasExp ? ['Expected'] : []), 'Total', 'Share']}
        rows={[...names.map(n => [n, published[n] ?? 0, ...(hasExp ? [exp(n)] : []), (published[n] ?? 0) + exp(n), pct((published[n] ?? 0) + exp(n), grand)]),
          ...(trans ? [[TRANSLATIONS, trans.total, ...(hasExp ? [''] : []), trans.total, pct(trans.total, grand)]] : []), ['Total', sum(names.map(n => published[n] ?? 0)) + (trans?.total ?? 0), ...(hasExp ? [sum(names.map(exp))] : []), grand, '']]}
        rowColors={{ ...Object.fromEntries(names.map((n, i) => [i, colorOf(n)])), ...(trans ? { [names.length]: TRANS_COLOR } : {}) }} />
      <H>{noun === 'Events' ? 'Event type' : 'Type of publication'} per year</H>
      <ColumnChart categories={cats} series={series} yTitle={noun} />
      <Table head={head} rows={body} rowColors={rowColors} />
    </>
  );
}

/** The statistics of the Google Sheet dashboards (from 2022), for publications or events. */
export function StatsView({ s, expected, pieYear, basePath }: { s: Stats; expected: Expected; pieYear: string; basePath: string }) {
  const ev = s.kind === 'events', done = ev ? 'Already held' : 'Already published', noun = ev ? 'Events' : 'Publications';
  const hasExp = expected.total > 0, ey = expected.year;
  const ys = [...s.years];
  if (hasExp) { if (!ys.length) ys.push(ey); while (ys[ys.length - 1] < ey) ys.push(ys[ys.length - 1] + 1); }
  const last = ys[ys.length - 1], prev = ys[ys.length - 2];
  const exp = (y: number) => (hasExp && y === ey ? expected.total : 0);
  const trY = (y: number) => s.translationsPerYear[y] ?? 0;
  const yearTotal = (y: number) => (s.perYear[y] ?? 0) + trY(y) + exp(y);
  const tot = s.dated + s.translations;
  if (!s.total && !s.translations && !hasExp) return <p className="hint">Nothing to show yet: scan the site first (Scan tab).</p>;

  // pies by quarter and by month (a year, or every year)
  const months = Array.from({ length: 12 }, (_, m) => (pieYear === 'all' ? sum(Object.values(s.monthPerYear).map(a => a[m])) : s.monthPerYear[+pieYear]?.[m] ?? 0));
  const quarters = [0, 1, 2, 3].map(q => sum(months.slice(q * 3, q * 3 + 3)));
  const colsPeriod = ys.flatMap(y => [`${y}\nJan–Aug`, `${y}\nSep–Dec`, ...(!ev && trY(y) ? [`${y}\nTranslations`] : [])]);
  const pv = (f: (y: number, k: 'a' | 'b' | 't') => number) => ys.flatMap(y => [f(y, 'a'), f(y, 'b'), ...(!ev && trY(y) ? [f(y, 't')] : [])]);

  const typeNames = ev ? EVENT_TYPE_NAMES : [...s.types.filter(c => c.name !== TRANSLATIONS).map(c => c.name), ...expected.byType.map(c => c.name).filter(n => !s.types.some(c => c.name === n)), ...(s.noType ? ['(no type)'] : [])];
  const published: Record<string, number> = Object.fromEntries((ev ? s.eventTypes : s.types).map(c => [c.name, c.count])); if (!ev && s.noType) published['(no type)'] = s.noType;
  const typeColor = (n: string) => colorFor(n, TYPE_COLORS);
  const yearHead: Record<number, string> = {}, periodHead: Record<number, string> = {};
  if (!ev) { yearHead[2] = TRANS_COLOR; periodHead[3] = TRANS_COLOR; }
  if (hasExp) { yearHead[ev ? 2 : 3] = EXPECTED_COLOR; periodHead[ev ? 3 : 4] = EXPECTED_COLOR; periodHead[ev ? 4 : 5] = EXPECTED_COLOR; }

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
      <p className="hint">Rows dated before {STATS_FIRST_YEAR} are not counted. The current year only counts what is already {ev ? 'held' : 'published'}, plus the expected items of the Master Calendar (grey).{!ev && ' Translations are orange.'} Hover a column for the detail.</p>
      <ColumnChart categories={ys.map(String)} yTitle={noun} series={[{ name: done, color: RED, values: ys.map(y => s.perYear[y] ?? 0) },
        ...(ev ? [] : [{ name: 'Translations', color: TRANS_COLOR, values: ys.map(trY) }]), ...(hasExp ? [{ name: 'Expected (until 31 Dec)', color: EXPECTED_COLOR, values: ys.map(exp) }] : [])]} />
      <Table head={['Year', done, ...(ev ? [] : ['Translations']), ...(hasExp ? ['Expected'] : []), 'Total']}
        headColors={yearHead}
        rows={[...ys.map(y => [String(y), s.perYear[y] ?? 0, ...(ev ? [] : [trY(y)]), ...(hasExp ? [exp(y) || ''] : []), yearTotal(y)]),
          ['Total', s.dated, ...(ev ? [] : [s.translations]), ...(hasExp ? [expected.total] : []), tot + expected.total],
          ...(ev && !hasExp ? [] : [['Total (original only)', s.dated, ...(ev ? [] : ['']), ...(hasExp ? [''] : []), s.dated]])]} />

      <H>{noun} by period of the year</H>
      <p className="hint">The current year is incomplete: its September–December figure only counts what is already {ev ? 'held' : 'published'}{hasExp ? ', and the grey part is what the Master Calendar still announces' : ''}.{!ev && ' Translations are not split by period: one orange column per year.'}</p>
      <ColumnChart categories={colsPeriod} yTitle={noun} series={[
        { name: done, color: RED, values: pv((y, k) => (k === 'a' ? s.period[y]?.[0] ?? 0 : k === 'b' ? s.period[y]?.[1] ?? 0 : 0)) },
        ...(ev ? [] : [{ name: 'Translations', color: TRANS_COLOR, values: pv((y, k) => (k === 't' ? trY(y) : 0)) }]),
        ...(hasExp ? [{ name: 'Expected (until 31 Dec)', color: EXPECTED_COLOR, values: pv((y, k) => (y === ey ? (k === 'a' ? expected.period[0] : k === 'b' ? expected.period[1] : 0) : 0)) }] : [])]} />
      <Table head={['Year', 'January–August', 'September–December', ...(ev ? [] : ['Translations']), ...(hasExp ? ['Expected Jan–Aug', 'Expected Sep–Dec'] : []), 'Total']}
        headColors={periodHead}
        rows={ys.map(y => { const p = s.period[y] ?? [0, 0], e: [number, number] = hasExp && y === ey ? expected.period : [0, 0];
          return [String(y), p[0], p[1], ...(ev ? [] : [trY(y)]), ...(hasExp ? (y === ey ? [e[0], e[1]] : ['', '']) : []), p[0] + p[1] + trY(y) + e[0] + e[1]]; })} />

      <H>{noun} by quarter and by month</H>
      <div className="chips">{[['all', 'All years'], ...ys.filter(y => s.monthPerYear[y]).map(y => [String(y), String(y)])].map(([v, l]) =>
        <Link key={v} href={`${basePath}?year=${v}`} className={'chip' + (pieYear === v ? ' active' : '')}>{l}</Link>)}</div>
      <p className="hint">{done} only{!ev ? ', translations not included' : ''}: what is still expected is in the Expected tab.</p>
      <Row>
        <div><Cap>By quarter</Cap><PieChart slices={['Q1 (Jan–Mar)', 'Q2 (Apr–Jun)', 'Q3 (Jul–Sep)', 'Q4 (Oct–Dec)'].map((label, i) => ({ label, value: quarters[i], color: QUARTER_COLORS[i] }))} /></div>
        <div><Cap>By month</Cap><PieChart slices={MONTH_NAMES.map((label, i) => ({ label: MONTH_ABBR[i], value: months[i], color: MONTH_COLORS[i] }))} /></div>
      </Row>

      {hasExp && <>
        <H>Expected until 31 December {ey}</H>
        <p className="hint">Read from the Master Calendar, nothing is typed here: every {ev ? 'event' : 'publication'} of {ey}, confirmed or not (also when the date is TBC), counts as expected. When a date is past, an item whose date is still TBC stays expected; an item with a confirmed date stops being expected and shows up above once it is on the website.{expected.alreadyOnSite ? ` ${expected.alreadyOnSite} item(s) already on the website with the same title are not counted twice.` : ''}{!ev && ' The types of the calendar are matched to the types of the website: Policy Brief, Policy Study and Book stay as they are, anything else is an Other Publication.'}</p>
        <div className="kpis">
          <div className="kpi"><b>{expected.total}</b><span>Expected</span></div>
          <div className="kpi"><b>{expected.period[0]}</b><span>January–August</span></div>
          <div className="kpi"><b>{expected.period[1]}</b><span>September–December</span></div>
          {expected.yearOnly > 0 && <div className="kpi"><b>{expected.yearOnly}</b><span>Only the year is known</span></div>}
        </div>
        <details><summary>The {expected.total} expected item(s)</summary>
          <Table head={['Date', 'Title', 'Type', 'Status']} rows={expected.items.map(i => [i.label, i.title, i.type, [i.dateTbc ? 'Date TBC' : 'Date confirmed', i.notConfirmed ? 'not confirmed' : ''].filter(Boolean).join(' · ')])} /></details>
      </>}

      <TypeSection noun={noun} names={typeNames} published={published} perYear={ev ? s.eventTypePerYear : s.typePerYear} expBy={Object.fromEntries(expected.byType.map(c => [c.name, c.count]))}
        ys={ys} ey={ey} hasExp={hasExp} trans={ev ? undefined : { total: s.translations, perYear: s.translationsPerYear }} colorOf={typeColor} />

      {ev && <>
        <H>Events by location</H>
        <Row>
          <div><PieChart slices={s.locations.map(c => ({ label: c.name, value: c.count, color: colorFor(c.name, LOCATION_COLORS) }))} /></div>
          <div><ColumnChart categories={ys.map(String)} yTitle="Events" series={s.locations.map(c => ({ name: c.name, color: colorFor(c.name, LOCATION_COLORS), values: ys.map(y => s.locationPerYear[c.name]?.[y] ?? 0) }))} /></div>
        </Row>
        <Table head={['Location', 'Count', 'Share']} rows={s.locations.map(c => [c.name, c.count, pct(c.count, s.total)])} rowColors={Object.fromEntries(s.locations.map((c, i) => [i, colorFor(c.name, LOCATION_COLORS)]))} />
        <H>Location per year</H>
        <Heat rows={s.locations.map(c => c.name)} years={ys} data={s.locationPerYear} colors={n => colorFor(n, LOCATION_COLORS)} />
      </>}

      <H>{noun} by main theme</H>
      <p className="hint">Only the main theme counts; a sub-theme counts in its main theme. Other themes are never counted.</p>
      <PieChart height={320} slices={s.themes.map(c => ({ label: c.name, value: c.count, color: themeColor(c.name) }))} />
      <Table head={['Main theme', 'Count', 'Share']} rows={s.themes.map(c => [c.name, c.count, pct(c.count, s.total)])} rowColors={Object.fromEntries(s.themes.map((c, i) => [i, themeColor(c.name)]))} />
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
