import type { Database } from "bun:sqlite";
import type { Audience, PostBackground } from "rukun-contract";
import { photoPicture } from "../src/contexts/media/generated/pictures.ts";
import type { PhotoScene } from "../src/contexts/media/generated/photos/scenes.ts";
import type { Random } from "../src/contexts/media/generated/random.ts";
import { DAY, dayName, HOUR, MINUTE, partOfDay, recently } from "./clock.ts";
import type { Friendships } from "./friendships.ts";
import type { Group } from "./groups.ts";
import { inserter } from "./insert.ts";
import type { MediaLibrary } from "./media.ts";
import { DEMO_ID, type Person } from "./people.ts";
import { popularity, weightedIndex } from "./spread.ts";
import { cardsOf, createDeck, type Card } from "./story-deck.ts";
import { TEXTS, type Language } from "./text/languages.ts";
import { fill, type Slots } from "./text/spin.ts";
import { TOPIC_IDS } from "./text/topics/index.ts";
import type { Story } from "./text/topics/topic.ts";

const POSTS = 6_000;
const SHARES = 380;
const GROUP_POSTS = 1_150;
const DEMO_POSTS = 48;

export interface Post {
  id: number;
  author: Person;
  group: Group | null;
  audience: Audience;
  sharedPost: Post | null;
  /** What it is about; comments and reactions follow from this. */
  card: Card;
  slots: Slots;
  hasPhotos: boolean;
  at: number;
  /** Expected share of comments and reactions. */
  appeal: number;
}

export const BACKGROUNDS: readonly PostBackground[] = ["sunset", "ocean", "forest", "berry", "night", "citrus"];
/** Backgrounds suit short texts only. */
const BACKGROUND_LIMIT = 130;
/** How many of the latest stories may not come back in front of the demo user. */
const MEMORY = 70;
const PHOTO_COUNTS = [[1, 56], [2, 15], [3, 11], [4, 9], [5, 5], [6, 4]] as const;

/** What a text by this person at this time may mention. */
export const slotsOf = (random: Random, person: Person, time: number, people: Person[], friends: Friendships, language: Language = "en"): Slots => {
  const friend = friends.of.get(person.id)!;
  return {
    city: person.city.name, place: random.pick(person.city.places), hometown: person.hometown, job: person.role.toLowerCase(), me: person.firstName,
    friend: friend.length ? people[random.pick(friend) - 1].firstName : "Rini", time: partOfDay(time, language), day: dayName(time, language),
    ...(person.city.station && { station: person.city.station }),
  };
};

export const seedPosts = (db: Database, random: Random, now: number, people: Person[], friends: Friendships, groups: Group[], media: MediaLibrary): Post[] => {
  const insertPost = inserter(db, "posts", ["id", "author_id", "group_id", "shared_post_id", "is_share", "audience", "text", "background", "feeling", "location", "created_at", "edited_at"]);
  const attach = inserter(db, "post_media", ["post_id", "position", "media_id"]);

  // One deck for what the demo user sees and one for the rest, so their feed does not repeat itself.
  const everything = cardsOf(TOPIC_IDS.filter((t) => t !== "groupTalk"));
  const [nearDeck, farDeck] = [createDeck(random, everything), createDeck(random, everything)];
  const groupDecks = new Map(groups.map((g) => [g, createDeck(random, cardsOf([...g.idea.topics, "groupTalk"]))]));
  const told = new Map<number, Set<Story>>(people.map((p) => [p.id, new Set()]));
  const texts = new Set<string>();
  const recentlyNear: Story[] = [];

  const nextAuthor = weightedIndex(random, people.map((p) => (p.id === DEMO_ID ? 0 : p.activity)));
  const nextGroup = weightedIndex(random, groups.map((g) => (g.members[0].id === DEMO_ID ? 2.4 : 1) * popularity(random, 0.4)));
  const kinds = random.shuffle([
    ...Array<"share">(SHARES).fill("share"), ...Array<"group">(GROUP_POSTS).fill("group"), ...Array<"demo">(DEMO_POSTS).fill("demo"),
    ...Array<"own">(POSTS - SHARES - GROUP_POSTS - DEMO_POSTS).fill("own"),
  ]);
  const times = Array.from({ length: POSTS }, () => recently(random, now, 365 * DAY, 2.5)).sort((a, b) => a - b);
  const posts: Post[] = [];

  times.forEach((at, index) => {
    const id = index + 1;
    let kind = kinds[index];
    const originals = kind === "share" ? posts.slice(-700).filter((p) => p.audience === "public" && !p.group && !p.sharedPost && p.at < at - 10 * MINUTE) : [];
    // Nothing to share in the first days.
    if (kind === "share" && !originals.length) kind = "own";

    const group = kind === "group" ? groups[nextGroup()] : null;
    const author = kind === "demo" ? people[DEMO_ID - 1] : group ? random.pick(group.members.filter((m) => group.joinedAt.get(m.id)! < at)) : people[nextAuthor()];
    const audience: Audience = group ? "public" : kind === "demo" ? random.weighted([["public", 50], ["friends", 46], ["only_me", 4]]) : random.weighted([["public", 52], ["friends", 45], ["only_me", 3]]);

    if (kind === "share") {
      // The demo user's own posts are shared a little more often than others.
      const ofDemo = originals.filter((p) => p.author.id === DEMO_ID && p.author !== author);
      const sharedPost = ofDemo.length && random.chance(0.06) ? random.pick(ofDemo) : random.pick([...originals].sort((a, b) => b.appeal - a.appeal).slice(0, 160));
      const byFriend = sharedPost.author.id === DEMO_ID ? people[random.pick(friends.of.get(DEMO_ID)!) - 1] : author;
      const shareAudience = random.chance(0.6) ? "public" : "friends";
      const { shareTexts, words } = TEXTS[sharedPost.card.language];
      const remark = fill(random.pick(shareTexts), random, slotsOf(random, author, at, people, friends, sharedPost.card.language), words);
      insertPost(id, byFriend.id, null, sharedPost.id, 1, shareAudience, remark, null, null, null, at, null);
      posts.push({ id, author: byFriend, group: null, audience: shareAudience, sharedPost, card: sharedPost.card, slots: { ...sharedPost.slots }, hasPhotos: false, at, appeal: popularity(random, 0.8) * 0.45 });
      return;
    }

    const isNear = author.id === DEMO_ID || friends.are(author.id, DEMO_ID) || group?.members[0].id === DEMO_ID;
    const deck = group ? groupDecks.get(group)! : isNear ? nearDeck : farDeck;
    const card = deck.draw(author, at, (s) => told.get(author.id)!.has(s) || (isNear && recentlyNear.includes(s)));
    const { story, topic, topicId, language } = card;
    const slots = slotsOf(random, author, at, people, friends, language);
    const { toneClosings, words } = TEXTS[language];
    told.get(author.id)!.add(story);
    if (isNear && recentlyNear.push(story) > MEMORY) recentlyNear.shift();
    const hasClosing = story.text.length > 60 && topicId !== "groupTalk" && random.chance(0.32);
    const closing = hasClosing ? `[ |\n\n]${random.pick(toneClosings[story.tone ?? topic.tone])}` : "";
    // Try a few wordings before accepting one that was used before.
    const before = { ...slots };
    let text = fill(story.text + closing, random, slots, words);
    for (let attempt = 0; attempt < 6 && texts.has(text); attempt++) {
      for (const key of Object.keys(slots)) if (!(key in before)) delete slots[key];
      text = fill(story.text + closing, random, slots, words);
    }
    texts.add(text);

    const scenes: readonly PhotoScene[] = story.photos ?? topic.photos;
    const photoCount = scenes.length && random.chance(0.64) ? random.weighted(PHOTO_COUNTS) : 0;
    const background = !photoCount && text.length <= BACKGROUND_LIMIT && !text.includes("\n") && random.chance(0.75) ? random.pick(BACKGROUNDS) : null;
    const feelings = story.feelings ?? topic.feelings;
    const feeling = !background && feelings.length && random.chance(0.24) ? random.pick(feelings) : null;
    const editedAt = random.chance(0.04) && now - at > HOUR ? at + random.int(2, 50) * MINUTE : null;
    insertPost(id, author.id, group?.id ?? null, null, 0, audience, text, background, feeling, !background && random.chance(photoCount ? 0.34 : 0.07) ? `${slots.place}, ${slots.city}` : null, at, editedAt);

    const portrait = random.chance(0.3);
    for (let position = 0; position < photoCount; position++) {
      // The first scene of a story fits it best.
      const scene = position === 0 && random.chance(0.6) ? scenes[0] : random.pick(scenes);
      attach(id, position, media.add(author.id, photoPicture(scene, random.int(0, 9999), photoCount > 2 && random.chance(0.25) ? !portrait : portrait), at));
    }
    const age = now - at;
    posts.push({
      id, author, group, audience, sharedPost: null, card, slots, hasPhotos: photoCount > 0, at,
      appeal: popularity(random, 0.95) * (0.5 + author.sociability / 2) * (photoCount ? 1.35 : 1) * (audience === "public" ? 1.25 : 0.9) * (author.id === DEMO_ID ? 2.6 : 1) * (age < HOUR ? 0.15 : age < 6 * HOUR ? 0.5 : 1),
    });
  });
  return posts;
};
