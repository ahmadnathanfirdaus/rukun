-- Push messages come in the language somebody uses Rukun in. Browsers that subscribed before tell theirs when Rukun is opened again.
ALTER TABLE push_subscriptions ADD COLUMN language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'id'));
