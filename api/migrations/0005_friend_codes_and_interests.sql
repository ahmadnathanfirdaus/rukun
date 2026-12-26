-- Made when somebody first asks for it. Asking again for a new one ends the old one.
ALTER TABLE users ADD COLUMN friend_code TEXT;
CREATE UNIQUE INDEX users_friend_code ON users (friend_code) WHERE friend_code IS NOT NULL;

CREATE TABLE user_interests (
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  interest TEXT NOT NULL,
  PRIMARY KEY (user_id, interest)
) WITHOUT ROWID;
