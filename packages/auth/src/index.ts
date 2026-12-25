import { clerkClient, currentUser } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { DOMAIN, MODULES, type Actor, type Module } from '@feps/core';

/** The signed-in colleague (@feps-europe.eu only), or null. Roles live in Clerk publicMetadata:
 *  {"role":"admin"} = everything · {"role":"editor","editorOf":["calendar","books"]} = validates those modules. Swapping Clerk means rewriting this file. */
export async function viewer(): Promise<Actor | null> {
  const u = await currentUser();
  if (!u) return null;
  const email = (u.primaryEmailAddress?.emailAddress ?? '').toLowerCase();
  if (!email.endsWith(DOMAIN)) return null;
  const meta = (u.publicMetadata ?? {}) as { role?: string; editorOf?: unknown; stats?: unknown };
  const admin = meta.role === 'admin';
  const modules = admin ? [...MODULES] : meta.role === 'editor' && Array.isArray(meta.editorOf) ? meta.editorOf.filter((m): m is Module => MODULES.includes(m as Module)) : [];
  return { id: u.id, name: [u.firstName, u.lastName].filter(Boolean).join(' ') || email, email, admin, modules, stats: admin || meta.stats === true };
}

/** Same, or a redirect to sign-in / the "denied" page. */
export async function me(): Promise<Actor> {
  const a = await viewer();
  if (!a) redirect((await currentUser()) ? '/denied' : '/sign-in');
  return a;
}

export type UserRow = { id: string; name: string; email: string; role: string; modules: string[]; stats: boolean; allowed: boolean };
export async function listUsers(): Promise<UserRow[]> {
  const c = await clerkClient();
  const { data } = await c.users.getUserList({ limit: 200, orderBy: '-created_at' });
  return data.map(u => {
    const meta = (u.publicMetadata ?? {}) as { role?: string; editorOf?: unknown; stats?: unknown };
    const email = u.primaryEmailAddress?.emailAddress ?? '';
    return { id: u.id, email, name: [u.firstName, u.lastName].filter(Boolean).join(' ') || email, allowed: email.toLowerCase().endsWith(DOMAIN),
      role: meta.role === 'admin' || meta.role === 'editor' ? meta.role : 'member', modules: Array.isArray(meta.editorOf) ? meta.editorOf.map(String) : [], stats: meta.stats === true };
  });
}
export async function setUserRoles(userId: string, role: 'member' | 'editor' | 'admin', modules: string[], stats = false) {
  const c = await clerkClient();
  await c.users.updateUserMetadata(userId, { publicMetadata: { role: role === 'member' ? null : role, editorOf: role === 'editor' ? modules.filter(m => (MODULES as readonly string[]).includes(m)) : null, stats: role !== 'admin' && stats ? true : null } });
}
