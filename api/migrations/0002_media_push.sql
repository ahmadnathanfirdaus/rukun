-- Video, audio, and files next to pictures. SQLite cannot change a CHECK, so the table is built again.
-- openDatabase() keeps foreign keys off meanwhile; otherwise dropping the old table would empty post_media and listing_media.
CREATE TABLE media_next (
  id INTEGER PRIMARY KEY,
  owner_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('image', 'video', 'audio', 'file')),
  url TEXT NOT NULL,
  width INTEGER NOT NULL, height INTEGER NOT NULL,
  alt TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  -- Picture shown before a video plays.
  poster_id INTEGER REFERENCES media (id) ON DELETE SET NULL,
  duration_ms INTEGER,
  -- NULL for generated pictures and for files uploaded before these columns existed.
  size_bytes INTEGER,
  file_name TEXT,
  mime_type TEXT
);
INSERT INTO media_next (id, owner_id, kind, url, width, height, alt, created_at)
  SELECT id, owner_id, kind, url, width, height, alt, created_at FROM media;
DROP TABLE media;
ALTER TABLE media_next RENAME TO media;
CREATE INDEX media_url ON media (url);
CREATE INDEX media_owner ON media (owner_id);
CREATE INDEX media_poster ON media (poster_id) WHERE poster_id IS NOT NULL;

-- Finding out quickly whether a file is still used anywhere.
CREATE INDEX post_media_media ON post_media (media_id);
CREATE INDEX listing_media_media ON listing_media (media_id);
CREATE INDEX users_avatar ON users (avatar_url);
CREATE INDEX users_cover ON users (cover_url);

-- media_url stays for pictures, also the generated ones that have no row in media.
ALTER TABLE messages ADD COLUMN media_id INTEGER REFERENCES media (id) ON DELETE SET NULL;
ALTER TABLE messages ADD COLUMN client_key TEXT;
UPDATE messages SET media_id = (SELECT m.id FROM media m WHERE m.url = messages.media_url AND m.owner_id = messages.sender_id)
  WHERE media_url LIKE '/media/uploads/%';
CREATE INDEX messages_media ON messages (media_id) WHERE media_id IS NOT NULL;
CREATE INDEX messages_media_url ON messages (media_url) WHERE media_url IS NOT NULL;
CREATE UNIQUE INDEX messages_client_key ON messages (conversation_id, sender_id, client_key) WHERE client_key IS NOT NULL;

ALTER TABLE stories ADD COLUMN media_id INTEGER REFERENCES media (id) ON DELETE SET NULL;
UPDATE stories SET media_id = (SELECT m.id FROM media m WHERE m.url = stories.media_url AND m.owner_id = stories.author_id)
  WHERE media_url LIKE '/media/uploads/%';
CREATE INDEX stories_media ON stories (media_id) WHERE media_id IS NOT NULL;
CREATE INDEX stories_media_url ON stories (media_url) WHERE media_url IS NOT NULL;

CREATE INDEX listings_seller ON listings (seller_id, created_at DESC);

CREATE TABLE upload_sessions (
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  purpose TEXT NOT NULL,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL CHECK (size_bytes > 0),
  received_bytes INTEGER NOT NULL DEFAULT 0 CHECK (received_bytes BETWEEN 0 AND size_bytes),
  -- Set once completed, so that completing again returns the same file.
  media_id INTEGER REFERENCES media (id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE INDEX upload_sessions_user ON upload_sessions (user_id);
CREATE INDEX upload_sessions_media ON upload_sessions (media_id) WHERE media_id IS NOT NULL;
-- Files that may be on disk without a row in media: written a moment before the row, or deleted a moment after it.
CREATE TABLE loose_files (
  name TEXT PRIMARY KEY,
  since INTEGER NOT NULL
) WITHOUT ROWID;

-- One row per browser. It disappears together with the session it was made in.
CREATE TABLE push_subscriptions (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  session_hash TEXT NOT NULL REFERENCES sessions (token_hash) ON DELETE CASCADE,
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL
);
CREATE INDEX push_subscriptions_user ON push_subscriptions (user_id);
CREATE INDEX push_subscriptions_session ON push_subscriptions (session_hash);
