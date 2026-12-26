-- Optional, run once in the Neon SQL Editor: adds to the Partners list the partners already typed in entries. Safe to run twice.
INSERT INTO options (kind, value)
SELECT DISTINCT 'partner', trim(p) FROM entries, unnest(string_to_array(partners, ', ')) AS p
WHERE deleted_at IS NULL AND trim(p) <> ''
ON CONFLICT DO NOTHING;
