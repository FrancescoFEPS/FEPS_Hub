import { zipSync, strToU8 } from 'fflate';
import { MONTH_ABBR, MONTH_NAMES } from './config';
import { dateInfo, entryRange, sortKey } from './dates';
import { splitList, type EntryFields } from './entry';

export type ExportEntry = EntryFields & { id: number; highlight: boolean };
export type ExportOptions = {
  title?: string; from?: string; to?: string; types?: string[]; main?: string; team?: string;
  hlOnly?: boolean; confirmedOnly?: boolean; fields?: string[]; layout?: string;
};
// What can be ticked in the export page: key, label, relative width (table layout), ticked by default
export const EXPORT_FIELDS = [
  { k: 'title', label: 'Title', w: 22, on: true }, { k: 'date', label: 'Date', w: 14, on: true }, { k: 'type', label: 'Type', w: 13, on: true },
  { k: 'organiser', label: 'Lead organiser', w: 12, on: true }, { k: 'location', label: 'Location', w: 12, on: false },
  { k: 'mainTheme', label: 'Main theme', w: 11, on: true }, { k: 'otherThemes', label: 'Other theme(s)', w: 12, on: false },
  { k: 'subthemes', label: 'Subtheme(s)', w: 15, on: false }, { k: 'description', label: 'Description', w: 28, on: true },
  { k: 'hook', label: 'Hook', w: 24, on: true }, { k: 'comms', label: 'Note to comms', w: 24, on: false },
  { k: 'partners', label: 'Partners', w: 14, on: false }, { k: 'teams', label: 'Team(s)', w: 12, on: false },
  { k: 'notes', label: 'Additional notes', w: 24, on: false }, { k: 'status', label: 'Status (TBC, highlight)', w: 14, on: false },
] as const;

export type ExportRow = { o: ExportEntry; label: string; sortKey: string };

/** Entries that match the filters, sorted by date. Used by the export page (count) and by the Word builder. */
export function exportRows(all: ExportEntry[], opt: ExportOptions): ExportRow[] {
  const types = opt.types?.length ? opt.types : ['Publication', 'Event', 'Other', 'Podcast'];
  const out: ExportRow[] = [];
  for (const o of all) {
    if (!types.includes(o.type)) continue;
    if (opt.confirmedOnly && o.tentative) continue;
    if (opt.hlOnly && !o.highlight) continue;
    if (opt.main && o.mainTheme !== opt.main && !o.otherThemes.split(', ').includes(opt.main)) continue;
    if (opt.team && !o.teams.split(', ').includes(opt.team)) continue;
    const r = entryRange(o);
    if (opt.from && r[1] < opt.from) continue;
    if (opt.to && r[0] > opt.to) continue;
    out.push({ o, label: dateInfo(o).label, sortKey: sortKey(o) });
  }
  return out.sort((a, b) => (a.sortKey < b.sortKey ? -1 : a.sortKey > b.sortKey ? 1 : a.o.title.localeCompare(b.o.title)));
}

function value(k: string, o: ExportEntry, label: string): string {
  switch (k) {
    case 'date': return label;
    case 'type': return o.type + (o.subtype ? ' – ' + o.subtype : '');
    case 'subthemes': return o.subthemes.split(', ').filter(Boolean).map(x => x.split(' › ').pop()).join(', ');
    case 'status': {
      const f: string[] = [];
      if (o.tentative) f.push('Not confirmed (TBC)');
      if (o.status === 'TBC') f.push('Date TBC');
      if (o.highlight) f.push('Highlighted');
      return f.length ? f.join(' · ') : 'Confirmed';
    }
    default: return String((o as Record<string, unknown>)[k] ?? '');
  }
}

const groupLabel = (key: string) => /^\d{4}-13$/.test(key) ? 'Year only – ' + key.slice(0, 4) : /^\d{4}-\d{2}/.test(key) ? MONTH_NAMES[+key.slice(5, 7) - 1] + ' ' + key.slice(0, 4) : 'No date';
function filterSummary(o: ExportOptions) {
  const f: string[] = [];
  if (o.from) f.push('from ' + o.from);
  if (o.to) f.push('to ' + o.to);
  if (o.types?.length && o.types.length < 4) f.push('type: ' + o.types.join(', '));
  if (o.main) f.push('theme: ' + o.main);
  if (o.team) f.push('team: ' + o.team);
  if (o.hlOnly) f.push('highlighted only');
  if (o.confirmedOnly) f.push('without the not confirmed entries');
  return f.length ? 'Filters: ' + f.join(', ') : 'All entries';
}

// ---- Word (.docx) built by hand: a docx is a zip of a few XML files
const wx = (s: unknown) => String(s ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
type RunOpt = { b?: boolean; i?: boolean; color?: string; sz?: number };
function run(text: string, o: RunOpt = {}) {
  const rpr = (o.b ? '<w:b/>' : '') + (o.i ? '<w:i/>' : '') + (o.color ? `<w:color w:val="${o.color}"/>` : '') + (o.sz ? `<w:sz w:val="${o.sz}"/><w:szCs w:val="${o.sz}"/>` : '');
  const body = text.split('\n').map((p, i) => (i ? '<w:br/>' : '') + `<w:t xml:space="preserve">${wx(p)}</w:t>`).join('');
  return `<w:r>${rpr ? `<w:rPr>${rpr}</w:rPr>` : ''}${body}</w:r>`;
}
type ParaOpt = { style?: string; keepNext?: boolean; border?: string; before?: number; after?: number };
function para(runs: string, o: ParaOpt = {}) {
  const ppr = (o.style ? `<w:pStyle w:val="${o.style}"/>` : '') + (o.keepNext ? '<w:keepNext/>' : '') +
    (o.border ? `<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="${o.border}"/></w:pBdr>` : '') +
    (o.after !== undefined ? `<w:spacing w:before="${o.before || 0}" w:after="${o.after}"/>` : '');
  return `<w:p>${ppr ? `<w:pPr>${ppr}</w:pPr>` : ''}${runs}</w:p>`;
}
const cell = (w: number, runs: string, fill?: string) =>
  `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${fill}"/>` : ''}</w:tcPr>${para(runs, { after: 40 })}</w:tc>`;

type Field = (typeof EXPORT_FIELDS)[number];
function listBody(rows: ExportRow[], fields: Field[]) {
  const hasTitle = fields.some(f => f.k === 'title');
  let body = '', last: string | null = null;
  rows.forEach((r, i) => {
    const g = r.sortKey.slice(0, 7);
    if (g !== last) { body += para(run(groupLabel(r.sortKey)), { style: 'Heading2' }); last = g; }
    body += para(run(hasTitle ? r.o.title : 'Entry ' + (i + 1), { b: true, sz: 24 }), { keepNext: true, before: 120, after: 40 });
    for (const f of fields) {
      if (f.k === 'title') continue;
      const v = value(f.k, r.o, r.label).trim();
      if (v) body += para(run(f.label + ': ', { b: true, color: 'A61C00' }) + run(v), { after: 40 });
    }
    body += para('', { border: 'D9DEE7', after: 80 });
  });
  return body;
}
// ---- "Calendar" layout: same look as the EP calendar document (month bar, week bar, 6 columns, red header)
const WIDTHS = [1428, 2120, 7672, 1325, 1473, 1119];
const HEAD = ['DATE', 'TITLE', 'DESCRIPTION (potential hooks, notes for comms..)', 'THEME(S) & SUBTHEME(S)', 'PARTNERS', 'TEAM'];
const cellP = (w: number, paras: string, fill?: string, span?: number) =>
  `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${span ? `<w:gridSpan w:val="${span}"/>` : ''}${fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${fill}"/>` : ''}<w:tcMar><w:top w:w="80" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:bottom w:w="80" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tcMar></w:tcPr>${paras}</w:tc>`;
const pd = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const iso = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (s: string, n: number) => { const d = pd(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
const mondayOf = (s: string) => addDays(s, -((pd(s).getUTCDay() + 6) % 7));
const dn = (s: string) => String(+s.slice(8, 10)), mon = (s: string) => MONTH_ABBR[+s.slice(5, 7) - 1];
const weekLabel = (m: string) => { const f = addDays(m, 4); return m.slice(5, 7) === f.slice(5, 7) ? `Week ${dn(m)}-${dn(f)} ${MONTH_NAMES[+m.slice(5, 7) - 1]}` : `Week ${dn(m)} ${mon(m)} - ${dn(f)} ${mon(f)}`; };
function dateCell(o: ExportEntry): string {
  let t = '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(o.exact)) {
    const a = o.exact, b = o.exactEnd > o.exact ? o.exactEnd : '';
    t = !b ? `${dn(a)} ${mon(a)}` : a.slice(0, 7) === b.slice(0, 7) ? `${dn(a)}-${dn(b)} ${mon(a)}` : `${dn(a)} ${mon(a)} - ${dn(b)} ${mon(b)}`;
  } else if (/^\d{4}-\d{2}$/.test(o.month)) t = MONTH_ABBR[+o.month.slice(5) - 1] + (o.monthEnd > o.month ? ' - ' + MONTH_ABBR[+o.monthEnd.slice(5) - 1] : '');
  else t = o.year || '';
  if (o.status === 'TBC' && t) t += ' TBC';
  return t + (o.dateNote ? '\n' + o.dateNote : '');
}
type Grp = { month: string; rank: number; key: string; label: string };
function groupOf(o: ExportEntry): Grp {
  if (/^\d{4}-\d{2}-\d{2}$/.test(o.exact)) { const m = mondayOf(o.exact); return { month: o.exact.slice(0, 7), rank: 0, key: m, label: weekLabel(m) }; }
  if (/^\d{4}-\d{2}$/.test(o.month)) return { month: o.month, rank: 1, key: '', label: `${MONTH_NAMES[+o.month.slice(5) - 1]} TBC` };
  return { month: (o.year || '9999') + '-13', rank: 2, key: '', label: o.year ? `${o.year} TBC` : 'No date' };
}
function calendarBody(rows: ExportRow[], initials: Record<string, string>) {
  const total = WIDTHS.reduce((a, w) => a + w, 0);
  const P = (t: string, o: RunOpt = {}) => para(run(t, { sz: 20, ...o }), { after: 20 });
  let t = `<w:tbl><w:tblPr><w:tblW w:w="${total}" w:type="dxa"/><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(x => `<w:${x} w:val="single" w:sz="6" w:space="0" w:color="000000"/>`).join('')}</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>${WIDTHS.map(w => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>`;
  t += '<w:tr><w:trPr><w:cantSplit/><w:tblHeader/></w:trPr>' + HEAD.map((h, i) => cellP(WIDTHS[i], P(h, { b: true, color: 'FFFFFF' }), 'A61C00')).join('') + '</w:tr>';
  const items = rows.map(r => ({ r, g: groupOf(r.o) })).sort((a, b) =>
    a.g.month < b.g.month ? -1 : a.g.month > b.g.month ? 1 : a.g.rank - b.g.rank || (a.g.key < b.g.key ? -1 : a.g.key > b.g.key ? 1 : 0) ||
    (a.r.sortKey < b.r.sortKey ? -1 : a.r.sortKey > b.r.sortKey ? 1 : a.r.o.title.localeCompare(b.r.o.title)));
  let lastMonth = '', lastSub = '';
  for (const { r, g } of items) {
    const o = r.o;
    if (g.month !== lastMonth) {
      lastMonth = g.month; lastSub = '';
      if (!g.month.endsWith('-13')) t += '<w:tr><w:trPr><w:cantSplit/></w:trPr>' + cellP(total, P(MONTH_NAMES[+g.month.slice(5) - 1] + ' ' + g.month.slice(0, 4), { b: true, color: 'FFFFFF', sz: 32 }), '666666', 6) + '</w:tr>';
    }
    const sub = g.rank + '|' + g.key + '|' + g.label;
    if (sub !== lastSub) { lastSub = sub; t += '<w:tr><w:trPr><w:cantSplit/></w:trPr>' + cellP(total, P(g.label, { b: true }), 'CCCCCC', 6) + '</w:tr>'; }
    const meta = [o.type + (o.subtype ? ' – ' + o.subtype : ''), o.location].filter(Boolean).join(' · ');
    const desc = [o.description, o.hook && 'Hook: ' + o.hook, o.comms && 'Comms: ' + o.comms].filter(Boolean).join('\n');
    const themes = [o.mainTheme, ...splitList(o.otherThemes)].filter(Boolean);
    const subs = splitList(o.subthemes).map(x => x.split(' › ').pop()).join(', ');
    const team = splitList(o.teams).map(n => initials[n] || n).join(', ');
    const cells = [
      P(dateCell(o)),
      P((o.highlight ? '★ ' : '') + o.title, { b: true }) + (o.tentative ? P('Not confirmed', { i: true, color: 'B45309' }) : '') + P(meta, { color: '6B7280', sz: 17 }),
      desc ? desc.split('\n').map(l => P(l)).join('') : P(''),
      (themes.length ? P(themes.join(', '), { b: true }) : '') + (subs ? P(subs, { sz: 18 }) : '') || P(''),
      P(o.partners), P(team),
    ];
    t += '<w:tr><w:trPr><w:cantSplit/></w:trPr>' + cells.map((c, j) => cellP(WIDTHS[j], c)).join('') + '</w:tr>';
  }
  return t + '</w:tbl><w:p/>';
}

const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const styles = () => {
  const b = (s: string) => `<w:${s} w:val="single" w:sz="4" w:space="0" w:color="BFC6D1"/>`;
  return XML + `<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Calibri"/><w:sz w:val="21"/><w:szCs w:val="21"/><w:lang w:val="en-GB" w:eastAsia="en-GB" w:bidi="ar-SA"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="80" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>` +
    '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>' +
    '<w:style w:type="character" w:default="1" w:styleId="DefaultParagraphFont"><w:name w:val="Default Paragraph Font"/><w:uiPriority w:val="1"/><w:semiHidden/></w:style>' +
    '<w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:uiPriority w:val="99"/><w:semiHidden/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>' +
    '<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="120"/></w:pPr><w:rPr><w:b/><w:color w:val="A61C00"/><w:sz w:val="44"/><w:szCs w:val="44"/></w:rPr></w:style>' +
    '<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="360" w:after="120"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:color w:val="A61C00"/><w:sz w:val="30"/><w:szCs w:val="30"/></w:rPr></w:style>' +
    `<w:style w:type="table" w:styleId="TableGrid"><w:name w:val="Table Grid"/><w:basedOn w:val="TableNormal"/><w:uiPriority w:val="59"/><w:tblPr><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(b).join('')}</w:tblBorders></w:tblPr></w:style></w:styles>`;
};

/** The whole .docx file (bytes). */
export function buildDocx(rows: ExportRow[], fieldKeys: string[], opt: ExportOptions, initials: Record<string, string> = {}): Uint8Array {
  const fields = EXPORT_FIELDS.filter(f => fieldKeys.includes(f.k));
  const table = String(opt.layout || '').toLowerCase() !== 'list'; // 'table' = the Calendar layout (default)
  const title = (opt.title || '').trim() || (table && rows[0] ? rows[0].sortKey.slice(0, 4) : 'FEPS Master Calendar');
  const now = new Date().toISOString().slice(0, 10);
  let body = para(run(title), { style: 'Title' }) +
    para(run(`Exported on ${now} · ${rows.length} entr${rows.length === 1 ? 'y' : 'ies'} · ${filterSummary(opt)}`, { color: '6B7280', sz: 18 }), { after: 200 });
  body += table ? calendarBody(rows, initials) : listBody(rows, fields);
  const sect = table
    ? '<w:sectPr><w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/><w:pgMar w:top="850" w:right="850" w:bottom="850" w:left="850" w:header="450" w:footer="450" w:gutter="0"/></w:sectPr>'
    : '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr>';
  const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  return zipSync({
    '[Content_Types].xml': strToU8(XML + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>'),
    '_rels/.rels': strToU8(XML + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="word/document.xml"/></Relationships>`),
    'word/document.xml': strToU8(XML + `<w:document ${NS}><w:body>${body}${sect}</w:body></w:document>`),
    'word/styles.xml': strToU8(styles()),
    'word/_rels/document.xml.rels': strToU8(XML + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/styles" Target="styles.xml"/></Relationships>`),
  });
}
