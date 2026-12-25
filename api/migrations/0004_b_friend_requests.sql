-- Who has to answer a request. Worked out from the pair, so it can never disagree with it.
ALTER TABLE friendships ADD COLUMN receiver_id INTEGER GENERATED ALWAYS AS (user_a + user_b - requested_by) VIRTUAL;
-- Finds the waiting requests of one person, newest first, without going through all their friends.
CREATE INDEX friendships_waiting ON friendships (receiver_id, created_at DESC, requested_by DESC) WHERE accepted_at IS NULL;
