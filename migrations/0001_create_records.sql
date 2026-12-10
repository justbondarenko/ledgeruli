PRAGMA foreign_keys = ON;

CREATE TABLE records (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL CHECK (date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  amount TEXT NOT NULL,
  currency TEXT NOT NULL CHECK (currency IN ('USD', 'EUR')),
  rate TEXT NOT NULL,
  rate_valid_from TEXT NOT NULL,
  gel_amount TEXT NOT NULL,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX records_date_idx ON records (date DESC);

CREATE TABLE attachments (
  id TEXT PRIMARY KEY,
  record_id TEXT NOT NULL REFERENCES records (id) ON DELETE CASCADE,
  object_key TEXT NOT NULL UNIQUE,
  filename TEXT NOT NULL,
  content_type TEXT NOT NULL,
  size INTEGER NOT NULL CHECK (size >= 0),
  created_at TEXT NOT NULL
);

CREATE INDEX attachments_record_id_idx ON attachments (record_id);
