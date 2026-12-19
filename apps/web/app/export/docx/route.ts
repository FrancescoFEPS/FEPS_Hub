import { buildDocx, exportRows, pickFields } from '@feps/core';
import { listEntries } from '@feps/db';
import { me } from '@feps/auth';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  await me();
  const q = new URL(req.url).searchParams;
  const list = (k: string) => (q.get(k) ?? '').split(',').filter(Boolean);
  const opt = { title: q.get('title') ?? '', from: q.get('from') ?? '', to: q.get('to') ?? '', types: list('types'), main: q.get('main') ?? '', team: q.get('team') ?? '',
    hlOnly: q.get('hl') === '1', confirmedOnly: q.get('conf') === '1', layout: q.get('layout') ?? 'List' };
  const fields = list('fields');
  if (!fields.length) return new Response('Please tick at least one field.', { status: 400 });
  const rows = exportRows((await listEntries(db)).map(r => ({ ...pickFields(r), id: r.id, highlight: r.highlight })), opt);
  if (!rows.length) return new Response('No entry matches these filters.', { status: 404 });
  const bytes = buildDocx(rows, fields, opt);
  return new Response(bytes as BodyInit, { headers: {
    'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'Content-Disposition': `attachment; filename="FEPS-Master-Calendar-${new Date().toISOString().slice(0, 10)}.docx"` } });
}
