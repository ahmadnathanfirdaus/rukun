ALTER TABLE groups ADD COLUMN accent TEXT;

-- Reports outlive the post, so the admins still see what was decided.
CREATE TABLE post_reports (
  id INTEGER PRIMARY KEY,
  group_id INTEGER NOT NULL REFERENCES groups (id) ON DELETE CASCADE,
  post_id INTEGER REFERENCES posts (id) ON DELETE SET NULL,
  author_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  reporter_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  excerpt TEXT NOT NULL,
  reason TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'kept', 'removed')),
  created_at INTEGER NOT NULL,
  handled_by INTEGER REFERENCES users (id) ON DELETE SET NULL,
  handled_at INTEGER
);
CREATE INDEX post_reports_group ON post_reports (group_id, status, created_at DESC);
CREATE INDEX post_reports_post ON post_reports (post_id);
CREATE INDEX post_reports_author ON post_reports (group_id, author_id);

CREATE TABLE group_log (
  id INTEGER PRIMARY KEY,
  group_id INTEGER NOT NULL REFERENCES groups (id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  actor_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  subject_id INTEGER REFERENCES users (id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL
);
CREATE INDEX group_log_group ON group_log (group_id, created_at DESC, id DESC);
