-- Create cards table for storing personalized Christmas cards and LINE OG thumbnails
CREATE TABLE IF NOT EXISTS cards (
  id TEXT PRIMARY KEY,
  recipient_name TEXT NOT NULL,
  wish TEXT NOT NULL,
  sender_name TEXT NOT NULL DEFAULT '',
  og_image BLOB,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_cards_created_at ON cards (created_at DESC);
