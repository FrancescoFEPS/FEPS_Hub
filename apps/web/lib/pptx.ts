import type PptxGenJS from 'pptxgenjs';
import { BODY, colWidths, planDeck, type Deck, type DeckChart, type DeckTable, type SlidePlan } from '@feps/core';

const FONT = 'Montserrat', RED = 'B90B09', INK = '1D1D22', GREY = '999999';
const I = (pt: number) => pt / 72; // the layout is in points (720 x 405), pptxgenjs wants inches
const hex = (c: string) => c.replace('#', '').toUpperCase();
const lum = (h: string) => { const n = parseInt(h, 16); return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255); };
const textOn = (h: string) => (lum(h) > 150 ? '000000' : 'FFFFFF');

type Pptx = InstanceType<typeof PptxGenJS>;
type Slide = ReturnType<Pptx['addSlide']>;

function header(slide: Slide, title: string) {
  slide.addText(title, { x: I(35), y: I(20), w: I(545), h: I(40), fontFace: FONT, fontSize: title.length > 44 ? 14 : 18, bold: true, color: RED, valign: 'middle', margin: 0 });
  slide.addShape('line', { x: I(35), y: I(65), w: I(650), h: 0, line: { color: 'E0E0E0', width: 1 } });
}

function chart(pptx: Pptx, slide: Slide, c: DeckChart) {
  const box = { x: I(BODY.x), y: I(BODY.y), w: I(BODY.w), h: I(BODY.h) };
  const font = { catAxisLabelFontFace: FONT, valAxisLabelFontFace: FONT, legendFontFace: FONT, dataLabelFontFace: FONT };
  if (c.type === 'pie') {
    const sl = c.slices.filter(s => s.value > 0);
    slide.addChart(pptx.ChartType.pie, [{ name: 'Count', labels: sl.map(s => s.label), values: sl.map(s => s.value) }],
      { ...box, ...font, chartColors: sl.map(s => hex(s.color)), showLegend: true, legendPos: 'r', legendFontSize: 9, showValue: true, showPercent: false, dataLabelFormatCode: '0;;;', dataLabelColor: 'FFFFFF', dataLabelFontSize: 9, dataLabelFontBold: true, dataBorder: { pt: 1, color: 'FFFFFF' } });
    return;
  }
  const series = c.series.filter(s => s.values.some(v => v > 0));
  const data = series.map(s => ({ name: s.name, labels: c.categories.map(x => x.replace('\n', ' ')), values: s.values }));
  if (c.type === 'bar') {
    slide.addChart(pptx.ChartType.bar, data, { ...box, ...font, barDir: 'bar', chartColors: series.map(s => hex(s.color)), showLegend: false, showValue: true, dataLabelFontSize: 7, catAxisLabelFontSize: 7, valAxisLabelFontSize: 8,
      catAxisOrientation: 'maxMin' as unknown as 'minMax', valGridLine: { color: 'E0E0E0', size: 0.5 }, catGridLine: { style: 'none' } });
    return;
  }
  slide.addChart(pptx.ChartType.bar, data, { ...box, ...font, barDir: 'col', barGrouping: 'stacked', chartColors: series.map(s => hex(s.color)), showLegend: true, legendPos: 'b', legendFontSize: 9,
    catAxisLabelFontSize: 9, valAxisLabelFontSize: 9, valGridLine: { color: 'E0E0E0', size: 0.5 }, catGridLine: { style: 'none' }, barGapWidthPct: 60 });
}

function table(pptx: Pptx, slide: Slide, t: DeckTable, rows: (string | number)[][], font: number) {
  const widths = colWidths(t);
  const border = { type: 'solid' as const, pt: 0.5, color: 'D9D9D9' };
  const head = t.head.map((h, i) => { const fill = hex(t.headColors?.[i] ?? t.headFill ?? INK); return { text: h, options: { bold: true, color: textOn(fill), fill: { color: fill }, align: (i ? 'center' : 'left') as 'center' | 'left', border } }; });
  type B = { type: 'solid'; pt: number; color: string };
  const body = rows.map(r => {
    const bar = t.rowColors?.[t.rows.indexOf(r)]; // colour bar at the left of the row (type, theme, translations…)
    return r.map((c, ci) => ({ text: String(c), options: { bold: ci === 0, align: (ci ? 'center' : 'left') as 'center' | 'left', color: INK, fill: { color: 'FFFFFF' },
      border: (ci === 0 && bar ? [border, border, border, { type: 'solid', pt: 3, color: hex(bar) } as B] : border) as B | [B, B, B, B] } }));
  });
  slide.addTable([head, ...body], { x: I(BODY.x), y: I(BODY.y), w: I(BODY.w), colW: widths.map(I), fontFace: FONT, fontSize: font, valign: 'middle', margin: [2, 4, 2, 4] });
}

/** Builds the PowerPoint (in the browser): background image optional (data: URL of PPT_Background_with_Logo.png). */
export async function buildPptx(deck: Deck, background?: string): Promise<Pptx> {
  const { default: PptxGenJS } = await import('pptxgenjs');
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9'; pptx.title = deck.title; pptx.company = 'FEPS';
  pptx.defineSlideMaster({ title: 'FEPS', background: background ? { data: background } : { color: 'FFFFFF' } });
  const plan = planDeck(deck), total = plan.length;
  plan.forEach((p: SlidePlan, i) => {
    const slide = pptx.addSlide({ masterName: 'FEPS' });
    if (p.kind === 'title') {
      slide.addText(deck.title, { x: I(60), y: I(140), w: I(560), h: I(80), fontFace: FONT, fontSize: 34, bold: true, color: RED, valign: 'bottom', margin: 0 });
      slide.addShape('rect', { x: I(67), y: I(228), w: I(70), h: I(4), fill: { color: RED }, line: { color: RED, width: 0 } });
      slide.addText(deck.subtitle, { x: I(60), y: I(242), w: I(560), h: I(24), fontFace: FONT, fontSize: 13, color: '555555', margin: 0 });
      slide.addText(`Generated on ${deck.date}`, { x: I(60), y: I(268), w: I(560), h: I(20), fontFace: FONT, fontSize: 10, color: GREY, margin: 0 });
      return;
    }
    if (p.kind === 'section') {
      slide.addText(p.number, { x: I(60), y: I(105), w: I(300), h: I(90), fontFace: FONT, fontSize: 60, bold: true, color: 'EFC3C2', margin: 0, valign: 'middle' });
      slide.addText(p.name, { x: I(60), y: I(185), w: I(560), h: I(60), fontFace: FONT, fontSize: 34, bold: true, color: RED, margin: 0, valign: 'middle' });
      slide.addShape('rect', { x: I(67), y: I(250), w: I(70), h: I(4), fill: { color: RED }, line: { color: RED, width: 0 } });
      slide.addText(deck.title, { x: I(60), y: I(265), w: I(560), h: I(20), fontFace: FONT, fontSize: 12, color: '888888', margin: 0 });
    } else {
      header(slide, p.kind === 'highlights' ? 'Highlights' : p.title);
      if (p.kind === 'highlights') {
        deck.cards.slice(0, 4).forEach((c, k) => {
          const x = BODY.x + (k % 2) * 335, y = BODY.y + 5 + Math.floor(k / 2) * 140;
          slide.addShape('rect', { x: I(x), y: I(y), w: I(315), h: I(125), fill: { color: 'FFFFFF' }, line: { color: 'E0E0E0', width: 1 } });
          slide.addShape('rect', { x: I(x), y: I(y), w: I(5), h: I(125), fill: { color: RED }, line: { color: RED, width: 0 } });
          slide.addText(c.label, { x: I(x + 16), y: I(y + 8), w: I(290), h: I(18), fontFace: FONT, fontSize: 10, color: '666666', margin: 0 });
          slide.addText(c.value, { x: I(x + 16), y: I(y + 28), w: I(290), h: I(50), fontFace: FONT, fontSize: c.value.length > 14 ? 18 : 30, bold: true, color: RED, margin: 0, valign: 'middle', fit: 'shrink' });
          slide.addText(c.note, { x: I(x + 16), y: I(y + 82), w: I(290), h: I(38), fontFace: FONT, fontSize: 9, color: c.noteColor ? hex(c.noteColor) : '666666', margin: 0, valign: 'top' });
        });
      } else if (p.kind === 'chart') chart(pptx, slide, p.chart);
      else {
        table(pptx, slide, p.table, p.rows, p.font);
        if (p.pages > 1) slide.addText(`Page ${p.page} of ${p.pages}`, { x: I(415), y: I(386), w: I(180), h: I(16), fontFace: FONT, fontSize: 8.5, italic: true, color: GREY, align: 'right', margin: 0 });
      }
    }
    slide.addText(`Source: feps-europe.eu  ·  Generated on ${deck.date}`, { x: I(35), y: I(388), w: I(370), h: I(14), fontFace: FONT, fontSize: 7.5, color: GREY, margin: 0 });
    slide.addText(`${i + 1} / ${total}`, { x: I(605), y: I(388), w: I(80), h: I(14), fontFace: FONT, fontSize: 7.5, color: GREY, align: 'right', margin: 0 });
  });
  return pptx;
}
