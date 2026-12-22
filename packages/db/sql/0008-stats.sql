-- Run once in the Neon SQL Editor (Statistics: scan of feps-europe.eu and translations). Safe to run twice.
CREATE TABLE IF NOT EXISTS stats_items (
  id serial PRIMARY KEY,
  kind text NOT NULL,
  link text NOT NULL UNIQUE,
  title text NOT NULL DEFAULT '', subtitle text NOT NULL DEFAULT '',
  date text NOT NULL DEFAULT '', end_date text NOT NULL DEFAULT '',
  main_theme text NOT NULL DEFAULT '', other_themes text NOT NULL DEFAULT '', type text NOT NULL DEFAULT '',
  location text NOT NULL DEFAULT '', location_group text NOT NULL DEFAULT '',
  people text NOT NULL DEFAULT '', network text NOT NULL DEFAULT '',
  related_events text NOT NULL DEFAULT '', related_publications text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending', error text NOT NULL DEFAULT '',
  scanned_at timestamp, notes text NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS stats_translations (
  id serial PRIMARY KEY,
  title text NOT NULL, language text NOT NULL DEFAULT '', link text NOT NULL DEFAULT '', date text NOT NULL DEFAULT '',
  original_title text NOT NULL DEFAULT '', original_link text NOT NULL DEFAULT '', notes text NOT NULL DEFAULT '',
  created_by text NOT NULL DEFAULT '', created_at timestamp DEFAULT now()
);
