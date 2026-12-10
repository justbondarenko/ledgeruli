-- Clients an invoice can be addressed to. An invoice copies these fields onto
-- itself, so a client row is the picker's source, never what a printed document
-- reads from.
CREATE TABLE clients (
  id TEXT PRIMARY KEY,
  legal_name TEXT NOT NULL,
  address_line1 TEXT,
  address_line2 TEXT,
  city TEXT,
  postal_code TEXT,
  country TEXT,
  phone TEXT,
  email TEXT,
  tax_id TEXT,
  -- Retired from the picker, still resolvable from the invoices that used it.
  archived_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX clients_archived_at_idx ON clients (archived_at);
