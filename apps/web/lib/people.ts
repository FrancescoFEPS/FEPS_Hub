import { THEMES, THEME_COLORS, splitList } from '@feps/core';
import { listPeople, subthemeMap, typeLists } from '@feps/db';
import { db } from './db';

/** What the Team(s) picker needs: active names, their teams and portfolios, and one-click groups. */
export async function peopleForForm() {
  const [ppl, types] = await Promise.all([listPeople(db, true), typeLists(db)]);
  const subthemes = await subthemeMap(db);
  const hints: Record<string, string> = {};
  for (const p of ppl) { const h = [p.teams, p.portfolios].filter(Boolean).join(', '); if (h) hints[p.name] = h; }
  const initials: Record<string, string> = {};
  for (const p of ppl) if (p.initials) initials[p.name] = p.initials;
  const groups = types.active.team.map(name => ({ name, members: ppl.filter(p => splitList(p.teams).includes(name)).map(p => p.name) })).filter(g => g.members.length);
  const portfolios = Object.keys(THEMES).map(name => ({ name, color: THEME_COLORS[name], members: ppl.filter(p => splitList(p.portfolios).includes(name)).map(p => p.name) })).filter(g => g.members.length);
  return { people: ppl.map(p => p.name), hints, initials, partners: types.active.partner, groups, portfolios, types, subthemes };
}
