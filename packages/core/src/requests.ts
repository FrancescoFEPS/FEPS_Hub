import type { Change } from './entry';
export type RequestType = 'New' | 'Edit' | 'Delete';
export const MODULES = ['calendar', 'books'] as const;
export type Module = (typeof MODULES)[number];
/** admin = everything. An editor validates only the modules listed in modules (Clerk publicMetadata: {"role":"editor","editorOf":["books"]}). */
export type Actor = { id?: string; name: string; email: string; admin: boolean; modules: Module[];
  /** May read the statistics (admins always). Clerk publicMetadata: {"stats":true} */ stats: boolean };
export const canValidate = (a: Actor, m: Module) => a.admin || a.modules.includes(m);
export type NewRequest = { type: RequestType; entryId?: number | null; title?: string; payload?: Record<string, unknown>; requestedBy: string; requestedByEmail: string };
export type EditPayload = { changes: Change[] };
export type DeletePayload = { reason?: string };
