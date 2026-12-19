import { pickFields } from '@feps/core';
import { listEntries } from '@feps/db';
import { me } from '@feps/auth';
import { db } from '@/lib/db';
import { ExportForm } from '@/components/ExportForm';

export const dynamic = 'force-dynamic';

export default async function Export() {
  await me();
  const rows = await listEntries(db);
  return (<><h2>Export to Word</h2><ExportForm entries={rows.map(r => ({ ...pickFields(r), id: r.id, highlight: r.highlight }))} /></>);
}
