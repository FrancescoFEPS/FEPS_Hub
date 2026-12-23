import type { Expected } from '@feps/core';
import { MONTH_ABBR } from '@feps/core';
import { H, Table } from './StatsTable';

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const quarters = (m: number[]) => [0, 1, 2, 3].map(q => sum(m.slice(q * 3, q * 3 + 3)));

/** What the Master Calendar still announces for the year, by month, by quarter and by period (publications and events). */
export function ExpectedView({ pubs, events }: { pubs: Expected; events: Expected }) {
  const year = pubs.year;
  const rows: [string, Expected][] = [['Publications', pubs], ['Events', events]];
  const total = (e: Expected) => e.total;
  const all = (f: (e: Expected) => (string | number)[]) => {
    const a = f(pubs), b = f(events);
    return a.map((v, i) => (typeof v === 'number' ? v + (b[i] as number) : v));
  };
  const months = (e: Expected) => [...e.months, e.yearOnly, total(e)];
  const qs = (e: Expected) => [...quarters(e.months), e.yearOnly, total(e)];
  const per = (e: Expected) => [e.period[0], e.period[1], e.yearOnly, total(e)];
  return (
    <>
      <div className="kpis">
        <div className="kpi"><b>{total(pubs) + total(events)}</b><span>Expected until 31 December {year}</span></div>
        <div className="kpi"><b>{total(pubs)}</b><span>Publications</span></div>
        <div className="kpi"><b>{total(events)}</b><span>Events</span></div>
      </div>
      <p className="hint">Read from the Master Calendar, nothing is typed here. Every publication and event of {year} counts, confirmed or not (a TBC date too). When a date is past, an item whose date is still TBC stays expected; an item with a confirmed date stops being expected and moves to the statistics once it is on the website. An item already on the website with the same title is not counted twice. “Year only” = the calendar only gives the year.</p>

      <H>By month</H>
      <Table head={['', ...MONTH_ABBR, 'Year only', 'Total']} rows={[...rows.map(([n, e]) => [n, ...months(e)]), ['Total', ...all(e => ['', ...months(e)]).slice(1)]]} />

      <H>By quarter</H>
      <Table head={['', 'Q1 (Jan–Mar)', 'Q2 (Apr–Jun)', 'Q3 (Jul–Sep)', 'Q4 (Oct–Dec)', 'Year only', 'Total']} rows={[...rows.map(([n, e]) => [n, ...qs(e)]), ['Total', ...all(e => ['', ...qs(e)]).slice(1)]]} />

      <H>By period of the year</H>
      <Table head={['', 'January–August', 'September–December', 'Year only', 'Total']} rows={[...rows.map(([n, e]) => [n, ...per(e)]), ['Total', ...all(e => ['', ...per(e)]).slice(1)]]} />

      {rows.map(([name, e]) => (
        <div key={name}>
          <H>{name}: expected by type</H>
          {e.byType.length ? <Table head={['Type', 'Count']} rows={e.byType.map(c => [c.name, c.count])} /> : <p className="hint">Nothing expected.</p>}
          {e.items.length > 0 && <details><summary>The {e.items.length} expected item(s)</summary>
            <Table head={['Date', 'Title', 'Type', 'Status']} rows={e.items.map(i => [i.label, i.title, i.type, [i.dateTbc ? 'Date TBC' : 'Date confirmed', i.notConfirmed ? 'not confirmed' : ''].filter(Boolean).join(' · ')])} /></details>}
        </div>))}
    </>
  );
}
