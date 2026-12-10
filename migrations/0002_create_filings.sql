-- One row per declared period. Presence means "filed"; the row is deleted to
-- undo a mistaken mark, so there is no status column to keep in sync.
CREATE TABLE filings (
  period TEXT PRIMARY KEY CHECK (period GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]'),
  filed_at TEXT NOT NULL
);
