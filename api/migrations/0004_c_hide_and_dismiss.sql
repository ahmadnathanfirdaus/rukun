-- A conversation is hidden for one member until a message with a higher id arrives. 0 means it never was.
ALTER TABLE conversation_members ADD COLUMN hidden_message_id INTEGER NOT NULL DEFAULT 0;

-- Dismissed notifications stay for a while, so that dismissing can be undone.
ALTER TABLE notifications ADD COLUMN dismissed_at INTEGER;
