import { listBooks } from '@feps/db';
import { me } from '@feps/auth';
import { db } from '@/lib/db';
import { toView } from '@/lib/books';
import { BookEditList } from '@/components/BookEditList';

export const dynamic = 'force-dynamic';

export default async function EditBooks() {
  await me();
  return (<><h2>Edit an entry</h2><p className="lead">Open a book to change anything in its complete entry.</p><BookEditList rows={(await listBooks(db)).map(toView)} /></>);
}
