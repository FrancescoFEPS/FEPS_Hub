import { notFound } from 'next/navigation';
import { me } from '@feps/auth';
import { OptionLists } from '@/components/OptionLists';

export const dynamic = 'force-dynamic';

export default async function StatsLists({ searchParams }: { searchParams: Promise<{ list?: string }> }) {
  const u = await me();
  if (!u.admin) notFound();
  return <OptionLists base="/stats/lists" current={(await searchParams).list} title="Lists" intro="Values offered in the Statistics forms. Add a language here to make it appear in the Translations form. Renaming a language is carried over to the translations already typed; a deactivated language is no longer offered; a deleted one stays on the translations that use it."
    kinds={[['stats_language', 'Languages']]} />;
}
