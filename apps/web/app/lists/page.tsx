import { notFound } from 'next/navigation';
import { canValidate } from '@feps/core';
import { me } from '@feps/auth';
import { OptionLists } from '@/components/OptionLists';

export const dynamic = 'force-dynamic';

export default async function Lists({ searchParams }: { searchParams: Promise<{ list?: string }> }) {
  const u = await me();
  if (!canValidate(u, 'calendar')) notFound();
  return <OptionLists base="/lists" current={(await searchParams).list} title="Lists" intro="Values offered in the form. Rename a value (it is carried over to existing entries), deactivate it to hide it, or delete it. Partners: the usual partners, picked from this list in the form (a new one can also be typed there and joins the list when the entry is approved). Sub-themes: add or delete them for each portfolio. Teams are assigned to people in the People tab."
    kinds={[['publication_type', 'Publication types'], ['event_type', 'Event types'], ['team', 'Teams'], ['partner', 'Partners'], ['subtheme', 'Sub-themes']]} />;
}
