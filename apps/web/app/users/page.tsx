import { notFound } from 'next/navigation';
import { MODULES } from '@feps/core';
import { listUsers, me } from '@feps/auth';
import { setRolesForm } from '../actions';

export const dynamic = 'force-dynamic';
const LABEL: Record<string, string> = { calendar: 'Master Calendar', books: 'Books register' };

export default async function Users() {
  const u = await me();
  if (!u.admin) notFound();
  const users = await listUsers();
  return (
    <>
      <h2>Users and roles</h2>
      <p className="lead"><b>Member</b>: can propose entries. <b>Editor</b>: validates the modules ticked (decisions, lists, numbers). <b>Admin</b>: everything, including this page. A colleague appears here after the first sign-in.</p>
      <div className="rows">{users.map(x => (
        <form key={x.id} action={setRolesForm} className="urow" style={{ opacity: x.allowed ? 1 : 0.55 }}>
          <input type="hidden" name="id" value={x.id} />
          <div className="pmain"><b>{x.name}</b>{x.name !== x.email && <span className="hint">{x.email}</span>}{!x.allowed && <span className="hint">Other domain: cannot use the site</span>}</div>
          <div className="uctl">
            <select name="role" defaultValue={x.role} disabled={x.id === u.id}>
              <option value="member">Member</option><option value="editor">Editor</option><option value="admin">Admin</option></select>
            <div className="opts">{MODULES.map(m => <label key={m}><input type="checkbox" name="module" value={m} defaultChecked={x.modules.includes(m)} disabled={x.id === u.id} /> {LABEL[m]}</label>)}</div>
          </div>
          <div className="uact">{x.id === u.id ? <span className="hint">You</span> : <button type="submit">Save</button>}</div>
        </form>))}</div>
      <p className="hint">The modules ticked only count for the Editor role.</p>
    </>
  );
}
