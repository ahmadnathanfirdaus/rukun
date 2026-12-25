-- Times are Unix milliseconds. Booleans are 0 or 1.
CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  avatar_url TEXT NOT NULL,
  cover_url TEXT NOT NULL,
  bio TEXT NOT NULL DEFAULT '',
  work TEXT, education TEXT, city TEXT, hometown TEXT,
  birthday TEXT,
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX users_name ON users (name COLLATE NOCASE);

CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);

-- One row per pair, with user_a < user_b.
CREATE TABLE friendships (
  user_a INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  user_b INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  requested_by INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  accepted_at INTEGER,
  PRIMARY KEY (user_a, user_b),
  CHECK (user_a < user_b)
) WITHOUT ROWID;
CREATE INDEX friendships_b ON friendships (user_b, user_a);
-- Accepted friendships seen from both sides.
CREATE VIEW friends (user_id, friend_id, since) AS
  SELECT user_a, user_b, accepted_at FROM friendships WHERE accepted_at IS NOT NULL
  UNION ALL
  SELECT user_b, user_a, accepted_at FROM friendships WHERE accepted_at IS NOT NULL;

-- Files uploaded or generated. Rows without an owner post are waiting to be attached.
CREATE TABLE media (
  id INTEGER PRIMARY KEY,
  owner_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('image', 'video')),
  url TEXT NOT NULL,
  width INTEGER NOT NULL, height INTEGER NOT NULL,
  alt TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);

CREATE TABLE groups (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  cover_url TEXT NOT NULL,
  is_private INTEGER NOT NULL DEFAULT 0,
  category TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE group_members (
  group_id INTEGER NOT NULL REFERENCES groups (id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('requested', 'member', 'admin')),
  joined_at INTEGER NOT NULL,
  PRIMARY KEY (group_id, user_id)
) WITHOUT ROWID;
CREATE INDEX group_members_user ON group_members (user_id, group_id);

CREATE TABLE posts (
  id INTEGER PRIMARY KEY,
  author_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  group_id INTEGER REFERENCES groups (id) ON DELETE CASCADE,
  shared_post_id INTEGER REFERENCES posts (id) ON DELETE SET NULL,
  -- Stays 1 after the original is deleted, so the share can say it is unavailable.
  is_share INTEGER NOT NULL DEFAULT 0,
  audience TEXT NOT NULL CHECK (audience IN ('public', 'friends', 'only_me')),
  text TEXT NOT NULL DEFAULT '',
  background TEXT, feeling TEXT, location TEXT,
  created_at INTEGER NOT NULL,
  edited_at INTEGER
);
CREATE INDEX posts_author ON posts (author_id, created_at DESC);
CREATE INDEX posts_group ON posts (group_id, created_at DESC);
CREATE INDEX posts_recent ON posts (created_at DESC);
CREATE INDEX posts_shared ON posts (shared_post_id);
CREATE TABLE post_media (
  post_id INTEGER NOT NULL REFERENCES posts (id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  media_id INTEGER NOT NULL REFERENCES media (id) ON DELETE CASCADE,
  PRIMARY KEY (post_id, position)
) WITHOUT ROWID;
CREATE TABLE saved_posts (
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  post_id INTEGER NOT NULL REFERENCES posts (id) ON DELETE CASCADE,
  saved_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, post_id)
) WITHOUT ROWID;

CREATE TABLE comments (
  id INTEGER PRIMARY KEY,
  post_id INTEGER NOT NULL REFERENCES posts (id) ON DELETE CASCADE,
  parent_id INTEGER REFERENCES comments (id) ON DELETE CASCADE,
  author_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX comments_post ON comments (post_id, parent_id, created_at);
CREATE INDEX comments_parent ON comments (parent_id, created_at);

CREATE TABLE post_reactions (
  post_id INTEGER NOT NULL REFERENCES posts (id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (post_id, user_id)
) WITHOUT ROWID;
CREATE TABLE comment_reactions (
  comment_id INTEGER NOT NULL REFERENCES comments (id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (comment_id, user_id)
) WITHOUT ROWID;

CREATE TABLE stories (
  id INTEGER PRIMARY KEY,
  author_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  media_url TEXT, text TEXT, background TEXT,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX stories_active ON stories (expires_at, author_id);
CREATE TABLE story_views (
  story_id INTEGER NOT NULL REFERENCES stories (id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  PRIMARY KEY (story_id, user_id)
) WITHOUT ROWID;

CREATE TABLE conversations (
  id INTEGER PRIMARY KEY,
  -- "3:17" for a chat between two people (smaller id first), NULL for group chats.
  direct_key TEXT UNIQUE,
  name TEXT,
  created_at INTEGER NOT NULL
);
CREATE TABLE conversation_members (
  conversation_id INTEGER NOT NULL REFERENCES conversations (id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  last_read_message_id INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (conversation_id, user_id)
) WITHOUT ROWID;
CREATE INDEX conversation_members_user ON conversation_members (user_id, conversation_id);
CREATE TABLE messages (
  id INTEGER PRIMARY KEY,
  conversation_id INTEGER NOT NULL REFERENCES conversations (id) ON DELETE CASCADE,
  sender_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  text TEXT NOT NULL DEFAULT '',
  media_url TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX messages_conversation ON messages (conversation_id, id DESC);

CREATE TABLE notifications (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  actor_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  reaction TEXT,
  post_id INTEGER REFERENCES posts (id) ON DELETE CASCADE,
  comment_id INTEGER REFERENCES comments (id) ON DELETE CASCADE,
  group_id INTEGER REFERENCES groups (id) ON DELETE CASCADE,
  event_id INTEGER REFERENCES events (id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  read_at INTEGER
);
CREATE INDEX notifications_user ON notifications (user_id, id DESC);

CREATE TABLE events (
  id INTEGER PRIMARY KEY,
  host_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
  cover_url TEXT NOT NULL, place TEXT NOT NULL,
  starts_at INTEGER NOT NULL, ends_at INTEGER NOT NULL
);
CREATE INDEX events_start ON events (starts_at);
CREATE TABLE event_responses (
  event_id INTEGER NOT NULL REFERENCES events (id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  response TEXT NOT NULL CHECK (response IN ('going', 'interested')),
  PRIMARY KEY (event_id, user_id)
) WITHOUT ROWID;

CREATE TABLE listings (
  id INTEGER PRIMARY KEY,
  seller_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
  price INTEGER NOT NULL CHECK (price >= 0),
  city TEXT NOT NULL, category TEXT NOT NULL, condition TEXT NOT NULL,
  is_sold INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX listings_recent ON listings (is_sold, category, created_at DESC);
CREATE TABLE listing_media (
  listing_id INTEGER NOT NULL REFERENCES listings (id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  media_id INTEGER NOT NULL REFERENCES media (id) ON DELETE CASCADE,
  PRIMARY KEY (listing_id, position)
) WITHOUT ROWID;
