-- Items live in a JSON column: they are only ever read and written with their
-- invoice, never queried or aggregated on their own.
--
-- The three snapshots are copies of the profile, the bank account and the
-- client as they were. An issued invoice must keep printing what it printed the
-- day it was issued, so the FKs exist for navigation, not for rendering.
CREATE TABLE invoices (
  id TEXT PRIMARY KEY,
  -- Assigned at issue, so deleting a draft cannot leave a gap in the sequence.
  number TEXT UNIQUE,
  seq INTEGER,
  status TEXT NOT NULL CHECK (status IN ('draft', 'issued', 'paid', 'void')),
  issue_date TEXT NOT NULL CHECK (issue_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  due_date TEXT NOT NULL CHECK (due_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  currency TEXT NOT NULL CHECK (currency IN ('USD', 'EUR')),
  total TEXT NOT NULL,
  items TEXT NOT NULL,
  client_id TEXT REFERENCES clients (id) ON DELETE SET NULL,
  client_snapshot TEXT NOT NULL,
  bank_account_id TEXT REFERENCES bank_accounts (id) ON DELETE SET NULL,
  bank_snapshot TEXT NOT NULL,
  issuer_snapshot TEXT NOT NULL,
  issued_at TEXT,
  paid_at TEXT,
  void_reason TEXT,
  paid_amount TEXT,
  paid_currency TEXT CHECK (paid_currency IN ('USD', 'EUR')),
  record_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX invoices_status_idx ON invoices (status);
CREATE INDEX invoices_issue_date_idx ON invoices (issue_date DESC);
CREATE INDEX invoices_client_id_idx ON invoices (client_id);
-- One number per year, and the next one is MAX(seq) for that year.
CREATE UNIQUE INDEX invoices_seq_year_idx ON invoices (substr(number, 5, 4), seq) WHERE seq IS NOT NULL;
