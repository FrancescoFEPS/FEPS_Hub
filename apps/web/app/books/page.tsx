import { listBooks } from '@feps/db';
import { me } from '@feps/auth';
import { db } from '@/lib/db';
import { toView } from '@/lib/books';
import { BooksTable } from '@/components/BooksTable';

export const dynamic = 'force-dynamic';

export default async function Books() {
  await me();
  return (<><h2>Publications</h2><BooksTable rows={(await listBooks(db)).map(toView)} /></>);
}
