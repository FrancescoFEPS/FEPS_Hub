import { notFound } from 'next/navigation';
import { THEMES, THEME_COLORS, canValidate } from '@feps/core';
import { listPeople, typeLists } from '@feps/db';
import { me } from '@feps/auth';
import { db } from '@/lib/db';
import { PeopleList } from '@/components/PeopleList';
import { addPersonForm } from '../actions';

export const dynamic = 'force-dynamic';

export default async function People() {
  const u = await me();
  if (!canValidate(u, 'calendar')) notFound();
  const [people, types] = await Promise.all([listPeople(db), typeLists(db)]);
  const teams = types.active.team;
  return (
    <>
      <h2>People</h2>
      <p className="lead">The names offered in the Team(s) field of an entry. Give each person a <b>team</b> (Comms, Events…) and the <b>portfolios</b> they work on (Social, Training, Economy, Digital…), so a colleague can add a whole team or a whole portfolio in one click. Teams are edited in Lists.</p>
      <PeopleList people={people.map(p => ({ id: p.id, name: p.name, initials: p.initials, role: p.role, email: p.email, teams: p.teams, portfolios: p.portfolios, active: p.active }))} teamOptions={teams} />
      <h3>Add a person</h3>
      <form action={addPersonForm} className="f">
        <div className="row"><label>Name *<input name="name" required /></label><label>Initials<input name="initials" /></label></div>
        <div className="row"><label>Role<input name="role" /></label><label>E-mail<input name="email" type="email" /></label></div>
        <div className="cols2">
          <div><b>Teams</b><div className="opts">{teams.map(t => <label key={t}><input type="checkbox" name="team" value={t} /> {t}</label>)}</div></div>
          <div><b>Portfolios</b><div className="opts">{Object.keys(THEMES).map(t => <label key={t}><input type="checkbox" name="portfolio" value={t} /><span className="dot" style={{ background: THEME_COLORS[t] }} /> {t}</label>)}</div></div>
        </div>
        <div><button className="go" type="submit">Add</button></div>
      </form>
    </>
  );
}
