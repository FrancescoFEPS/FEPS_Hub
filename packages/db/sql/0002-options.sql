-- Run once in the Neon SQL Editor (adds the editable type lists). Safe to run twice.
CREATE TABLE IF NOT EXISTS options (
  id serial PRIMARY KEY,
  kind text NOT NULL,
  value text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  CONSTRAINT options_kind_value_unique UNIQUE (kind, value)
);
