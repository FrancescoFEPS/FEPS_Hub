import { pickFields } from '@feps/core';
import type { EntryRow } from '@feps/db';
import type { CalEntry } from '@/components/Calendar';

const stamp = (d: Date | null) => (d ? d.toISOString().slice(0, 16).replace('T', ' ') : '');
export const toCal = (r: EntryRow): CalEntry => ({
  ...pickFields(r), id: r.id, highlight: r.highlight,
  editedLabel: r.editCount > 0 ? `${stamp(r.modifiedAt)} · ${r.modifiedBy}${r.editCount > 1 ? ` (${r.editCount} edits)` : ''}` : '',
});
export { stamp };
