CREATE TABLE declaration_reminder_log (
  reminder_date TEXT PRIMARY KEY NOT NULL,
  last_attempt_hour TEXT NOT NULL,
  sent_at TEXT
);
