import type { Database } from "bun:sqlite";
import { createRandom } from "../src/contexts/media/generated/random.ts";
import { seedConversations } from "./conversations.ts";
import { seedEvents } from "./events.ts";
import { seedFriendships } from "./friendships.ts";
import { seedGroups } from "./groups.ts";
import { seedListings } from "./listings.ts";
import { createMediaLibrary } from "./media.ts";
import { seedNotifications } from "./notifications.ts";
import { seedPeople } from "./people.ts";
import { seedPosts } from "./posts.ts";
import { seedResponses } from "./responses.ts";
import { seedSavedPosts } from "./saved.ts";
import { seedStories } from "./stories.ts";

export interface SeedOptions {
  /** The same seed and time always give the same data, apart from password hashes. */
  seed?: number;
  now?: number;
}

/** Fills an empty database with dummy people and activity. */
export const seedDatabase = (db: Database, { seed = 1, now = Date.now() }: SeedOptions = {}): void => {
  // Every subject has its own generator, so changing one leaves the others as they were.
  const randomFor = (subject: string) => createRandom(`${seed}:${subject}`);

  db.transaction(() => {
    const media = createMediaLibrary(db);
    const people = seedPeople(db, randomFor("people"), now);
    const friends = seedFriendships(db, randomFor("friendships"), now, people);
    const groups = seedGroups(db, randomFor("groups"), now, people);
    const posts = seedPosts(db, randomFor("posts"), now, people, friends, groups, media);
    const responses = seedResponses(db, randomFor("responses"), now, people, friends, posts);
    seedSavedPosts(db, randomFor("saved"), now, people, friends, posts);
    seedStories(db, randomFor("stories"), now, people, friends);
    seedConversations(db, randomFor("conversations"), now, people, friends);
    const events = seedEvents(db, randomFor("events"), now, people, friends);
    seedListings(db, randomFor("listings"), now, people, friends, media);
    seedNotifications(db, randomFor("notifications"), now, people, friends, posts, responses, events);
  })();
};
