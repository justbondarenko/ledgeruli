-- The issuer's own details, copied onto every invoice at creation and frozen at
-- issue. One row, forced by the CHECK: there is one business behind this app.
CREATE TABLE profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  legal_name TEXT NOT NULL,
  address_line1 TEXT NOT NULL,
  address_line2 TEXT,
  city TEXT NOT NULL,
  postal_code TEXT,
  country TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  tax_id TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE bank_accounts (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  beneficiary TEXT NOT NULL,
  bank_name TEXT NOT NULL,
  iban TEXT NOT NULL,
  swift TEXT NOT NULL,
  is_default INTEGER NOT NULL DEFAULT 0 CHECK (is_default IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- "Exactly one default" is a database rule, not an application convention, so a
-- second default cannot be written even by a caller that forgot to clear the first.
CREATE UNIQUE INDEX bank_accounts_default_idx ON bank_accounts (is_default) WHERE is_default = 1;
