CREATE TABLE offers (
  id INTEGER PRIMARY KEY,
  listing_id INTEGER NOT NULL REFERENCES listings (id) ON DELETE CASCADE,
  buyer_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  price INTEGER NOT NULL CHECK (price >= 0),
  note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'accepted', 'declined', 'withdrawn', 'done')),
  created_at INTEGER NOT NULL,
  answered_at INTEGER,
  done_at INTEGER
);
CREATE INDEX offers_listing ON offers (listing_id, created_at DESC);
-- One open offer per person, and one accepted offer at a time per listing.
CREATE UNIQUE INDEX offers_open ON offers (listing_id, buyer_id) WHERE status IN ('waiting', 'accepted');
CREATE UNIQUE INDEX offers_accepted ON offers (listing_id) WHERE status = 'accepted';

-- About the seller, so it stays when the listing is deleted.
CREATE TABLE seller_reviews (
  id INTEGER PRIMARY KEY,
  offer_id INTEGER UNIQUE REFERENCES offers (id) ON DELETE SET NULL,
  seller_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  buyer_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  stars INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5),
  text TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);
CREATE INDEX seller_reviews_seller ON seller_reviews (seller_id);

ALTER TABLE notifications ADD COLUMN listing_id INTEGER REFERENCES listings (id) ON DELETE CASCADE;

-- People somebody brings along to an event.
ALTER TABLE event_responses ADD COLUMN guests INTEGER NOT NULL DEFAULT 0 CHECK (guests BETWEEN 0 AND 9);
