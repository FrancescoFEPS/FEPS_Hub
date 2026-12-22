-- Run once in the Neon SQL Editor (portfolios = themes of the people). Safe to run twice.
ALTER TABLE people ADD COLUMN IF NOT EXISTS portfolios text NOT NULL DEFAULT '';
