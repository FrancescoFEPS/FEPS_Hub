-- Run once in the Neon SQL Editor (Books register module). Safe to run twice.
CREATE TABLE IF NOT EXISTS books (
  id serial PRIMARY KEY,
  year text NOT NULL, seq integer NOT NULL,
  type text NOT NULL DEFAULT '', title text NOT NULL, authors text NOT NULL DEFAULT '', date text NOT NULL DEFAULT '',
  place text NOT NULL DEFAULT '', publisher text NOT NULL DEFAULT '', deposit text NOT NULL DEFAULT '', isbn text NOT NULL DEFAULT '',
  topic1 text NOT NULL DEFAULT '', topic2 text NOT NULL DEFAULT '', link text NOT NULL DEFAULT '', printed text NOT NULL DEFAULT '', notes text NOT NULL DEFAULT '',
  created_at timestamp DEFAULT now(), created_by text NOT NULL DEFAULT '',
  cancelled_at timestamp, cancelled_by text NOT NULL DEFAULT '', cancel_reason text NOT NULL DEFAULT '',
  CONSTRAINT books_year_seq_unique UNIQUE (year, seq)
);
CREATE TABLE IF NOT EXISTS book_requests (
  id serial PRIMARY KEY,
  type text NOT NULL, book_id integer, title text DEFAULT '', payload jsonb DEFAULT '{}'::jsonb,
  requested_by text DEFAULT '', requested_by_email text DEFAULT '', requested_at timestamp DEFAULT now(),
  status text DEFAULT 'pending', decided_by text, decided_at timestamp, comment text DEFAULT '', result text DEFAULT ''
);
CREATE TABLE IF NOT EXISTS book_numbers (
  id serial PRIMARY KEY,
  kind text NOT NULL, number text NOT NULL,
  used boolean NOT NULL DEFAULT false, used_by text NOT NULL DEFAULT '',
  CONSTRAINT book_numbers_kind_number_unique UNIQUE (kind, number)
);
