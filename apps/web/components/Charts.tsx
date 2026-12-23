'use client';
import { useEffect, useState } from 'react';
import { Chart as ChartJS, ArcElement, BarElement, CategoryScale, LinearScale, Legend, Tooltip, type Plugin } from 'chart.js';
import { Bar, Pie } from 'react-chartjs-2';

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Legend, Tooltip);

/** Colour of the text and of the grid: follows the light / dark mode of the site. */
function useInk() {
  const [c, setC] = useState({ ink: '#1d1d22', rule: '#e2e4e8' });
  useEffect(() => {
    const read = () => { const s = getComputedStyle(document.documentElement); setC({ ink: s.getPropertyValue('--ink').trim() || '#1d1d22', rule: s.getPropertyValue('--rule').trim() || '#e2e4e8' }); };
    read();
    const mo = new MutationObserver(read);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => mo.disconnect();
  }, []);
  return c;
}

// A hatched fill (same colour, diagonal stripes): used to show what is only expected.
const cache: Record<string, CanvasPattern | string> = {};
function hatch(color: string): CanvasPattern | string {
  if (cache[color]) return cache[color];
  const c = document.createElement('canvas'); c.width = c.height = 8;
  const g = c.getContext('2d');
  if (!g) return color;
  g.fillStyle = color + '55'; g.fillRect(0, 0, 8, 8);
  g.strokeStyle = color; g.lineWidth = 3;
  g.beginPath(); g.moveTo(-2, 10); g.lineTo(10, -2); g.moveTo(-2, 2); g.lineTo(2, -2); g.moveTo(6, 10); g.lineTo(10, 6); g.stroke();
  return (cache[color] = g.createPattern(c, 'repeat') ?? color);
}

export type Slice = { label: string; value: number; color: string; hatch?: boolean };

const pieValues: Plugin<'pie'> = {
  id: 'pieValues',
  afterDatasetsDraw(chart) {
    const { ctx } = chart, meta = chart.getDatasetMeta(0), data = chart.data.datasets[0].data as number[];
    ctx.save(); ctx.font = '600 12px Montserrat, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    meta.data.forEach((arc, i) => {
      const a = arc as unknown as { startAngle: number; endAngle: number; getCenterPoint(): { x: number; y: number } };
      if (!data[i] || a.endAngle - a.startAngle < 0.32) return;
      const p = a.getCenterPoint();
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.fillStyle = '#fff';
      ctx.strokeText(String(data[i]), p.x, p.y); ctx.fillText(String(data[i]), p.x, p.y);
    });
    ctx.restore();
  },
};

/** Pie chart: hover a slice to see its value and its share. A hatched slice is an expected item. */
export function PieChart({ slices, height = 280 }: { slices: Slice[]; height?: number }) {
  const { ink } = useInk();
  const data = slices.filter(s => s.value > 0), total = data.reduce((a, s) => a + s.value, 0);
  if (!total) return <p className="hint">Nothing to show.</p>;
  return (
    <div className="chartbox" style={{ height }}>
      <Pie plugins={[pieValues]}
        data={{ labels: data.map(s => s.label), datasets: [{ data: data.map(s => s.value), backgroundColor: (ctx: { dataIndex: number }) => { const sl = data[ctx.dataIndex]; return (sl.hatch ? hatch(sl.color) : sl.color) as string; }, borderColor: '#fff', borderWidth: 2, hoverOffset: 8 }] }}
        options={{ maintainAspectRatio: false, color: ink,
          plugins: { legend: { position: 'right', labels: { color: ink, boxWidth: 14, font: { family: 'Montserrat, sans-serif' } } },
            tooltip: { callbacks: { label: c => ` ${c.label}: ${c.parsed} (${Math.round((c.parsed / total) * 1000) / 10}%)` } } } }} />
    </div>
  );
}

export type Series = { name: string; color: string; values: number[]; hatch?: boolean };

const columnTotals: Plugin<'bar'> = {
  id: 'columnTotals',
  afterDatasetsDraw(chart) {
    const { ctx } = chart, n = chart.data.labels?.length ?? 0;
    ctx.save(); ctx.font = '600 12px Montserrat, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillStyle = (chart.options as { color?: string }).color ?? '#333';
    for (let i = 0; i < n; i++) {
      let total = 0, top: { x: number; y: number } | null = null;
      chart.data.datasets.forEach((d, k) => { const v = Number((d.data as number[])[i]) || 0; if (v > 0 && !chart.getDatasetMeta(k).hidden) { total += v; const el = chart.getDatasetMeta(k).data[i] as unknown as { x: number; y: number }; if (!top || el.y < top.y) top = { x: el.x, y: el.y }; } });
      if (top) ctx.fillText(String(total), (top as { x: number }).x, (top as { y: number }).y - 3);
    }
    ctx.restore();
  },
};

/** Stacked column chart: hover a column to see every part of it and its total. */
export function ColumnChart({ categories, series, height = 320, yTitle }: { categories: string[]; series: Series[]; height?: number; yTitle?: string }) {
  const { ink, rule } = useInk();
  const shown = series.filter(s => s.values.some(v => v > 0));
  if (!shown.length) return <p className="hint">Nothing to show.</p>;
  return (
    <div className="chartbox" style={{ height }}>
      <Bar plugins={[columnTotals]}
        data={{ labels: categories.map(c => c.split('\n')), datasets: shown.map(s => ({ label: s.name, data: s.values, backgroundColor: s.hatch ? () => hatch(s.color) as string : s.color, borderColor: s.color, borderWidth: s.hatch ? 1 : 0, maxBarThickness: 64 })) }}
        options={{ maintainAspectRatio: false, color: ink, layout: { padding: { top: 18 } },
          scales: { x: { stacked: true, grid: { display: false }, ticks: { color: ink } }, y: { stacked: true, beginAtZero: true, grid: { color: rule }, ticks: { color: ink, precision: 0 }, title: { display: !!yTitle, text: yTitle ?? '', color: ink } } },
          plugins: { legend: { position: 'bottom', labels: { color: ink, boxWidth: 14, font: { family: 'Montserrat, sans-serif' } } },
            tooltip: { mode: 'index', intersect: false, itemSort: (a, b) => b.datasetIndex - a.datasetIndex,
              filter: i => Number(i.parsed.y) > 0,
              callbacks: { footer: items => (items.length > 1 ? `Total: ${items.reduce((a, i) => a + Number(i.parsed.y), 0)}` : '') } } } }} />
    </div>
  );
}
