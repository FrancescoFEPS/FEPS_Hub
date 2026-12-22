import { pgTable, serial, text, boolean, timestamp, jsonb, integer, unique } from 'drizzle-orm/pg-core';

const t = (name: string) => text(name).notNull().default('');

// Same fields as the Sheet version. Dates are text (YYYY-MM-DD / YYYY-MM / YYYY) so partial dates keep working.
export const entries = pgTable('entries', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  type: text('type').notNull(), // Publication | Event | Podcast | Other
  subtype: t('subtype'),
  exact: t('exact'), exactEnd: t('exact_end'), month: t('month'), monthEnd: t('month_end'), year: t('year'),
  status: t('status'), dateNote: t('date_note'), // date status: Confirmed | TBC
  tentative: boolean('tentative').notNull().default(false), // entry not confirmed (❓)
  organiser: t('organiser'), location: t('location'),
  mainTheme: t('main_theme'), otherThemes: t('other_themes'), subthemes: t('subthemes'),
  description: t('description'), hook: t('hook'), comms: t('comms'), partners: t('partners'), teams: t('teams'), notes: t('notes'),
  highlight: boolean('highlight').notNull().default(false),
  createdBy: t('created_by'), createdAt: timestamp('created_at').defaultNow(),
  modifiedAt: timestamp('modified_at'), modifiedBy: t('modified_by'), editCount: integer('edit_count').notNull().default(0),
  deletedAt: timestamp('deleted_at'), // soft delete: nothing is lost
});

export const requests = pgTable('requests', {
  id: serial('id').primaryKey(),
  type: text('type').notNull(), // New | Edit | Delete
  entryId: integer('entry_id'),
  title: text('title').default(''),
  payload: jsonb('payload').default({}), // New: the entry; Edit: {changes}; Delete: {reason}
  requestedBy: text('requested_by').default(''), requestedByEmail: text('requested_by_email').default(''),
  requestedAt: timestamp('requested_at').defaultNow(),
  status: text('status').default('pending'), // pending | approved | rejected | error
  decidedBy: text('decided_by'), decidedAt: timestamp('decided_at'), comment: text('comment').default(''), result: text('result').default(''),
});

export const history = pgTable('history', {
  id: serial('id').primaryKey(),
  at: timestamp('at').defaultNow(), who: t('who'),
  entryId: integer('entry_id'), entryTitle: t('entry_title'),
  action: t('action'), field: t('field'), oldValue: t('old_value'), newValue: t('new_value'),
});

// The old "Teams" tab: names offered in the Team(s) list of the form.
export const people = pgTable('people', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(), initials: t('initials'), role: t('role'), email: t('email'),
  teams: t('teams'), // groups such as Comms, Events: names from the options table, joined by ", "
  portfolios: t('portfolios'), // the themes (portfolios) the person works on: Economy, Digital…, joined by ", "
  active: boolean('active').notNull().default(true),
});

// Lists an admin can extend: publication types and event types (kind = publication_type | event_type).
// A deactivated value is no longer offered in the form but stays valid for entries that already use it.
export const options = pgTable('options', {
  id: serial('id').primaryKey(),
  kind: text('kind').notNull(), value: text('value').notNull(),
  active: boolean('active').notNull().default(true),
}, t => ({ uniq: unique('options_kind_value_unique').on(t.kind, t.value) }));

// ---- Books register (legal deposit)
export const books = pgTable('books', {
  id: serial('id').primaryKey(),
  year: text('year').notNull(), seq: integer('seq').notNull(), // numbering restarts at 1 every year; cancelled numbers are never reused
  type: t('type'), title: text('title').notNull(), authors: t('authors'), date: t('date'), place: t('place'), publisher: t('publisher'),
  deposit: t('deposit'), isbn: t('isbn'), topic1: t('topic1'), topic2: t('topic2'), link: t('link'), printed: t('printed'), notes: t('notes'),
  createdAt: timestamp('created_at').defaultNow(), createdBy: t('created_by'),
  cancelledAt: timestamp('cancelled_at'), cancelledBy: t('cancelled_by'), cancelReason: t('cancel_reason'),
}, t => ({ uniq: unique('books_year_seq_unique').on(t.year, t.seq) }));

export const bookRequests = pgTable('book_requests', {
  id: serial('id').primaryKey(),
  type: text('type').notNull(), // New | Edit | Cancel
  bookId: integer('book_id'), title: text('title').default(''),
  payload: jsonb('payload').default({}),
  requestedBy: text('requested_by').default(''), requestedByEmail: text('requested_by_email').default(''), requestedAt: timestamp('requested_at').defaultNow(),
  status: text('status').default('pending'), // pending | approved | rejected | error
  decidedBy: text('decided_by'), decidedAt: timestamp('decided_at'), comment: text('comment').default(''), result: text('result').default(''),
});

// The free ISBN and KBR numbers. A new book that needs one gets the first free number.
export const bookNumbers = pgTable('book_numbers', {
  id: serial('id').primaryKey(),
  kind: text('kind').notNull(), number: text('number').notNull(), // kind = isbn | kbr
  used: boolean('used').notNull().default(false), usedBy: t('used_by'),
}, t => ({ uniq: unique('book_numbers_kind_number_unique').on(t.kind, t.number) }));

// What changed in the Books register: one row per field (like the calendar history).
export const bookHistory = pgTable('book_history', {
  id: serial('id').primaryKey(),
  at: timestamp('at').defaultNow(), who: t('who'),
  bookId: integer('book_id'), bookRef: t('book_ref'), bookTitle: t('book_title'),
  action: t('action'), field: t('field'), oldValue: t('old_value'), newValue: t('new_value'),
});

// ---- Statistics (admins): pages of feps-europe.eu read by the scan
// status: pending (to scan) | ok | upcoming (event not over yet, not counted) | error
export const statsItems = pgTable('stats_items', {
  id: serial('id').primaryKey(),
  kind: text('kind').notNull(), // publication | event
  link: text('link').notNull().unique(),
  title: t('title'), subtitle: t('subtitle'),
  date: t('date'), endDate: t('end_date'), // YYYY-MM-DD, '' when the page has no date (publication date, or event start)
  mainTheme: t('main_theme'), otherThemes: t('other_themes'), type: t('type'),
  location: t('location'), locationGroup: t('location_group'),
  people: t('people'), network: t('network'), relatedEvents: t('related_events'), relatedPublications: t('related_publications'),
  status: text('status').notNull().default('pending'), error: t('error'),
  scannedAt: timestamp('scanned_at'), notes: t('notes'), // notes are typed by hand and never overwritten by a scan
});

// Translations are typed by hand (no page to scan).
export const statsTranslations = pgTable('stats_translations', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(), language: t('language'), link: t('link'), date: t('date'),
  originalTitle: t('original_title'), originalLink: t('original_link'), notes: t('notes'),
  createdBy: t('created_by'), createdAt: timestamp('created_at').defaultNow(),
});
