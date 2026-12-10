-- Optional in both directions. A payment for an invoice raised outside this app
-- is an ordinary record, and the link is only ever made from the invoice side.
ALTER TABLE records ADD COLUMN invoice_id TEXT REFERENCES invoices (id) ON DELETE SET NULL;

CREATE INDEX records_invoice_id_idx ON records (invoice_id);
