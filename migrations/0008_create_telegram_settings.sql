CREATE TABLE telegram_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  bot_token TEXT,
  chat_id TEXT,
  CHECK ((bot_token IS NULL) = (chat_id IS NULL))
);
