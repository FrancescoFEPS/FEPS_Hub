import { notFound } from 'next/navigation';
import { canValidate } from '@feps/core';
import { me } from '@feps/auth';
import { OptionLists } from '@/components/OptionLists';

export const dynamic = 'force-dynamic';

export default async function BookLists({ searchParams }: { searchParams: Promise<{ list?: string }> }) {
  const u = await me();
  if (!canValidate(u, 'books')) notFound();
  return <OptionLists base="/books/lists" current={(await searchParams).list} title="Lists" intro="Options of the publication form. Rename a value (it is carried over to existing books), deactivate it to hide it, or delete it. If the publishers include “Other”, the form asks to type the publisher."
    kinds={[['book_type', 'Types of publication'], ['book_publisher', 'Publishers'], ['book_printed', 'Printed options']]} />;
}
