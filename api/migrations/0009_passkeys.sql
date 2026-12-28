-- Signing in with the lock of a device instead of a password. Nothing in here is secret.
CREATE TABLE passkeys (
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  public_key TEXT NOT NULL,
  algorithm INTEGER NOT NULL,
  counter INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  last_used_at INTEGER
) WITHOUT ROWID;
CREATE INDEX passkeys_user ON passkeys (user_id, created_at);

-- What a device was asked, until it answers. The browser has the token in a cookie, and here is only a hash of it.
CREATE TABLE passkey_questions (
  token_hash TEXT PRIMARY KEY,
  question TEXT NOT NULL,
  expires_at INTEGER NOT NULL
) WITHOUT ROWID;
