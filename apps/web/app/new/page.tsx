import { me } from '@feps/auth';
import { peopleForForm } from '@/lib/people';
import { EntryForm } from '@/components/EntryForm';

export const dynamic = 'force-dynamic';

export default async function NewEntry() {
  const u = await me();
  const { people, hints, initials, groups, portfolios, partners, types, subthemes } = await peopleForForm();
  return (<><h2>New entry</h2><p className="meta">Submitting as {u.name}.</p><EntryForm subthemes={subthemes} people={people} hints={hints} initials={initials} groups={groups} portfolios={portfolios} partners={partners} pubTypes={types.active.publication} eventTypes={types.active.event} /></>);
}
