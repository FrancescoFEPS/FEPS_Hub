import { notFound } from 'next/navigation';
import { canValidate } from '@feps/core';
import { listCancelledBooks } from '@feps/db';
import { me } from '@feps/auth';
import { db } from '@/lib/db';
import { toView } from '@/lib/books';
import { BooksTable } from '@/components/BooksTable';

export const dynamic = 'force-dynamic';

export default async function Cancelled() {
  const u = await me();
  if (!canValidate(u, 'books')) notFound();
  return (<><h2>Cancelled entries</h2><p className="lead">Kept for the record. Their numbers are never reused.</p><BooksTable rows={(await listCancelledBooks(db)).map(toView)} readOnly /></>);
}
