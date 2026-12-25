import type { Database } from "bun:sqlite";
import type { Random } from "../src/contexts/media/generated/random.ts";
import { DAY } from "./clock.ts";
import type { Friendships } from "./friendships.ts";
import { inserter } from "./insert.ts";
import { DEMO_ID, type Person } from "./people.ts";
import type { Post } from "./posts.ts";

const DEMO_SAVED = 26;
const OTHERS_SAVED = 1_400;

/** Posts people keep for later; always ones they may read. */
export const seedSavedPosts = (db: Database, random: Random, now: number, people: Person[], friends: Friendships, posts: Post[]): void => {
  const insert = inserter(db, "saved_posts", ["user_id", "post_id", "saved_at"]);
  const save = (person: number, post: Post) => insert(person, post.id, Math.floor(post.at + random.next() * Math.min(5 * DAY, now - post.at)));
  const isOpen = (post: Post) => post.audience === "public" && !post.group?.isPrivate;

  const nearDemo = posts.filter((p) => p.author.id !== DEMO_ID && !p.sharedPost && p.at > now - 120 * DAY && (p.group ? p.group.members[0].id === DEMO_ID : p.audience !== "only_me" && friends.are(p.author.id, DEMO_ID)));
  for (const post of random.sample(nearDemo, DEMO_SAVED)) save(DEMO_ID, post);

  const popular = posts.filter(isOpen).sort((a, b) => b.appeal - a.appeal).slice(0, 2_000);
  const taken = new Set<string>();
  while (taken.size < OTHERS_SAVED) {
    const [person, post] = [random.int(2, people.length), random.pick(popular)];
    if (taken.has(`${person}:${post.id}`)) continue;
    taken.add(`${person}:${post.id}`);
    save(person, post);
  }
};
