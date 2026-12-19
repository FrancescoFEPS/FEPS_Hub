import { pickBook } from '@feps/core';
import type { BookRow } from '@feps/db';
import type { BookView } from '@/components/BooksTable';
export const toView = (r: BookRow): BookView => ({ id: r.id, year: r.year, seq: r.seq, ...pickBook(r), deposit: r.deposit, isbn: r.isbn, reason: r.cancelReason });
