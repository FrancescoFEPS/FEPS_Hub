'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

type Item = [string, string];
const CAL: Item[] = [['/', 'Calendar'], ['/new', 'New entry'], ['/edit', 'Edit an entry'], ['/export', 'Export']];
const CAL_EDITOR: Item[] = [['/approvals', 'Approvals'], ['/history', 'History'], ['/people', 'People'], ['/lists', 'Lists']];
const BOOKS: Item[] = [['/books', 'Publications'], ['/books/new', 'Add a publication'], ['/books/edit', 'Edit an entry']];
const STATS_VIEWS: Item[] = [['/stats/publications', 'Publications'], ['/stats/events', 'Events'], ['/stats/expected', 'Expected'], ['/stats/translations', 'Translations'], ['/stats/lists', 'Lists']];
const STATS_SCANS: Item[] = [['/stats/scan', 'Scan'], ['/stats/items/publications', 'Publication scans'], ['/stats/items/events', 'Event scans'], ['/stats/manual', 'Manual entries']];
const BOOKS_EDITOR: Item[] = [['/books/approvals', 'Approvals'], ['/books/history', 'History'], ['/books/numbers', 'ISBN / KBR numbers'], ['/books/lists', 'Lists'], ['/books/cancelled', 'Cancelled']];

export function NavLinks({ can }: { can: { calendar: boolean; books: boolean; admin: boolean; stats: boolean } }) {
  const path = usePathname();
  const inBooks = path.startsWith('/books'), inAdmin = path.startsWith('/users'), inStats = path.startsWith('/stats');
  const on = ([h]: Item) => (h === '/' || h === '/books' ? path === h : path.startsWith(h));
  const link = (i: Item) => <Link key={i[0]} href={i[0]} className={on(i) ? 'on' : ''}>{i[1]}</Link>;
  const main = inAdmin || inStats ? [] : inBooks ? BOOKS : CAL, editor = inBooks ? BOOKS_EDITOR : CAL_EDITOR, ok = !inAdmin && !inStats && (inBooks ? can.books : can.calendar);
  return (
    <>
      <div className="switch" role="tablist" aria-label="Tool">
        <Link href="/" className={!inBooks && !inAdmin && !inStats ? 'on' : ''}>Master Calendar</Link>
        <Link href="/books" className={inBooks ? 'on' : ''}>Publications</Link>
        {can.stats && <Link href="/stats/publications" className={inStats ? 'on' : ''}>Statistics</Link>}
      </div>
      <nav>
        {inStats && <><span className="navgroup">Statistics</span>{STATS_VIEWS.slice(0, can.admin ? undefined : 3).map(link)}{can.admin && <><span className="navgroup">Scans</span>{STATS_SCANS.map(link)}</>}</>}
        {main.map(link)}
        {ok && <><span className="navgroup">Validators</span>{editor.map(link)}</>}
        {can.admin && <>{!inAdmin && <span className="navgroup">Admin</span>}{link(['/users', 'Users and roles'])}</>}
      </nav>
    </>
  );
}
