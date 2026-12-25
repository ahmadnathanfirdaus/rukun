import type { Database } from "bun:sqlite";
import { photoPicture } from "../src/contexts/media/generated/pictures.ts";
import { PHOTO_SCENES } from "../src/contexts/media/generated/photos/scenes.ts";
import type { Random } from "../src/contexts/media/generated/random.ts";
import { DAY, HOUR } from "./clock.ts";
import type { Friendships } from "./friendships.ts";
import { inserter } from "./insert.ts";
import { DEMO_ID, type Person } from "./people.ts";
import { BACKGROUNDS, slotsOf } from "./posts.ts";
import { fill } from "./text/spin.ts";
import { STORY_TEXTS } from "./text/topics/short.ts";

const STORIES = 250;

/** Stories of the last day, all still visible. */
export const seedStories = (db: Database, random: Random, now: number, people: Person[], friends: Friendships): void => {
  const insert = inserter(db, "stories", ["id", "author_id", "media_url", "text", "background", "created_at", "expires_at"]);
  const insertView = inserter(db, "story_views", ["story_id", "user_id"]);

  const friendsOfDemo = random.sample(friends.of.get(DEMO_ID)!, 34);
  const others = random.sample(people.map((p) => p.id).filter((id) => id !== DEMO_ID && !friends.are(id, DEMO_ID)), 90);
  const authors = [DEMO_ID, DEMO_ID, ...friendsOfDemo, ...others];
  while (authors.length < STORIES) authors.push(random.pick(random.chance(0.35) ? friendsOfDemo : others));
  /** The demo user has seen all stories of these people and none of the rest. */
  const seenByDemo = new Set(friendsOfDemo.slice(0, 13));

  const drafts = authors.map((authorId) => ({ author: people[authorId - 1], at: Math.floor(now - random.between(0.1, authorId === DEMO_ID ? 9 : 22.5) * HOUR) })).sort((a, b) => a.at - b.at);
  drafts.forEach(({ author, at }, index) => {
    const id = index + 1;
    const withPhoto = random.chance(0.62);
    const text = fill(random.pick(STORY_TEXTS), random, slotsOf(random, author, at, people, friends));
    insert(id, author.id, withPhoto ? photoPicture(random.pick(PHOTO_SCENES), random.int(0, 9999), true).url : null, withPhoto && random.chance(0.6) ? null : text, withPhoto ? null : random.pick(BACKGROUNDS), at, at + DAY);
    const reach = Math.min(0.75, (now - at) / (16 * HOUR));
    for (const friend of friends.of.get(author.id)!) if (friend === DEMO_ID ? seenByDemo.has(author.id) : random.chance(reach)) insertView(id, friend);
  });
};
