'use client';
import { useState } from 'react';
import { MONTH_ABBR } from '@feps/core';
import { MONTH_COLORS, QUARTER_COLORS } from '@/lib/ui';
import { PieChart } from './Charts';

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

/** Pies by quarter and by month. The year buttons change the pies in place: the page does not reload and does not move. */
export function PeriodPies({ monthPerYear, years, done, note }: { monthPerYear: Record<number, number[]>; years: number[]; done: string; note: string }) {
  const [year, setYear] = useState('all');
  const months = Array.from({ length: 12 }, (_, m) => (year === 'all' ? sum(Object.values(monthPerYear).map(a => a[m])) : monthPerYear[+year]?.[m] ?? 0));
  const quarters = [0, 1, 2, 3].map(q => sum(months.slice(q * 3, q * 3 + 3)));
  return (
    <>
      <div className="chips">{[['all', 'All years'], ...years.filter(y => monthPerYear[y]).map(y => [String(y), String(y)])].map(([v, l]) =>
        <button key={v} type="button" className={'chip' + (year === v ? ' active' : '')} onClick={() => setYear(v)}>{l}</button>)}</div>
      <p className="hint">{done} only{note}: what is still expected is in the Expected tab.</p>
      <div className="chartrow">
        <div><div className="chartcap">By quarter</div><PieChart slices={['Q1 (Jan–Mar)', 'Q2 (Apr–Jun)', 'Q3 (Jul–Sep)', 'Q4 (Oct–Dec)'].map((label, i) => ({ label, value: quarters[i], color: QUARTER_COLORS[i] }))} /></div>
        <div><div className="chartcap">By month</div><PieChart slices={MONTH_ABBR.map((label, i) => ({ label, value: months[i], color: MONTH_COLORS[i] }))} /></div>
      </div>
    </>
  );
}
