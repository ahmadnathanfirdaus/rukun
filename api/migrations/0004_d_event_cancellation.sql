-- When the host called the event off. The event stays, so that people who had answered see what happened.
ALTER TABLE events ADD COLUMN cancelled_at INTEGER;
-- 1 when the host gave no end. ends_at then says when the event counts as over.
ALTER TABLE events ADD COLUMN is_open_ended INTEGER NOT NULL DEFAULT 0;

-- The marketplace reads the newest first and stops at a full page, whatever else is filtered.
CREATE INDEX listings_newest ON listings (is_sold, created_at DESC, id DESC);
