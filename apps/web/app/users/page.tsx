import { notFound } from 'next/navigation';
import { listUsers, me } from '@feps/auth';
import { UserRow } from '@/components/UserRow';

export const dynamic = 'force-dynamic';

export default async function Users() {
  const u = await me();
  if (!u.admin) notFound();
  const users = await listUsers();
  return (
    <>
      <h2>Users and roles</h2>
      <p className="lead"><b>Member</b>: can propose entries. <b>Editor</b>: validates the modules ticked (decisions, lists, numbers). <b>Admin</b>: everything, including this page. <b>Statistics (view)</b>: lets a member or an editor see the publication, event and expected statistics (no scan, no changes). A colleague appears here after the first sign-in.</p>
      <div className="rows">{users.map(x => <UserRow key={x.id} user={x} meId={u.id} />)}</div>
      <p className="hint">The two modules only apply to the Editor role. A change is active at the colleague's next page load.</p>
    </>
  );
}
