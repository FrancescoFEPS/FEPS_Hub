-- Run once in the Neon SQL Editor (history of changes of the Books register). Safe to run twice.
CREATE TABLE IF NOT EXISTS book_history (
  id serial PRIMARY KEY,
  at timestamp DEFAULT now(), who text NOT NULL DEFAULT '',
  book_id integer, book_ref text NOT NULL DEFAULT '', book_title text NOT NULL DEFAULT '',
  action text NOT NULL DEFAULT '', field text NOT NULL DEFAULT '', old_value text NOT NULL DEFAULT '', new_value text NOT NULL DEFAULT ''
);
