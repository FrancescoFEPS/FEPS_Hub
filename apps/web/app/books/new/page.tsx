import { bookLists } from '@feps/db';
import { me } from '@feps/auth';
import { db } from '@/lib/db';
import { BookForm } from '@/components/BookForm';

export const dynamic = 'force-dynamic';

export default async function AddBook() {
  const u = await me();
  const { active } = await bookLists(db);
  return (<><h2>Add a publication</h2><p className="meta">Submitting as {u.name}.</p><BookForm lists={active} /></>);
}
