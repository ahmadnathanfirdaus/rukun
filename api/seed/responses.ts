import type { Database } from "bun:sqlite";
import type { ReactionKind } from "rukun-contract";
import type { Random } from "../src/contexts/media/generated/random.ts";
import { DAY, HOUR, MINUTE } from "./clock.ts";
import type { Friendships } from "./friendships.ts";
import { inserter } from "./insert.ts";
import { DEMO_ID, type Person } from "./people.ts";
import type { Post } from "./posts.ts";
import { divide, popularity } from "./spread.ts";
import { TEXTS } from "./text/languages.ts";
import { fill, type Slots } from "./text/spin.ts";
import { TONE_REACTIONS } from "./text/topics/tones.ts";

const COMMENTS = 45_000;
const POST_REACTIONS = 148_000;
const COMMENT_REACTIONS = 32_000;
/** More than this would run out of fitting texts. */
const MAX_COMMENTS = 60;
const MAX_STRANGERS = 170;

export interface Comment {
  id: number;
  post: Post;
  parent: Comment | null;
  author: Person;
  text: string;
  at: number;
}
export interface Reaction {
  post: Post;
  comment: Comment | null;
  person: Person;
  kind: ReactionKind;
  at: number;
}
export interface Responses {
  comments: Comment[];
  /** Only those of the last weeks, for notifications. */
  recentReactions: Reaction[];
}

/** People who can see the post, the closest first. The demo user mostly reads along, which leaves something to react to. */
const audienceOf = (random: Random, post: Post, people: Person[], friends: Friendships): { close: Person[]; strangers: Person[] } => {
  const skipDemo = random.chance(0.75);
  const others = (p: Person) => p !== post.author && !(skipDemo && p.id === DEMO_ID);
  if (post.group) return { close: post.group.members.filter((p) => others(p) && post.group!.joinedAt.get(p.id)! < post.at), strangers: [] };
  if (post.audience === "only_me") return { close: [], strangers: [] };
  const close = friends.of.get(post.author.id)!.map((id) => people[id - 1]).filter(others);
  return { close, strangers: post.audience === "public" ? random.sample(people, MAX_STRANGERS).filter((p) => others(p) && !friends.are(p.id, post.author.id)) : [] };
};

/** Soon after it was posted for most, days later for some. Always in the past. */
const later = (random: Random, at: number, now: number, within: number): number =>
  Math.min(now - 1000, Math.floor(at + 20_000 + random.next() ** 3.2 * Math.max(0, Math.min(within, now - at) - 21_000)));

export const seedResponses = (db: Database, random: Random, now: number, people: Person[], friends: Friendships, posts: Post[]): Responses => {
  const audiences = posts.map((post) => audienceOf(random, post, people, friends));
  const sizes = audiences.map(({ close, strangers }) => ({ close: Math.floor(close.length * 0.86), strangers: strangers.length }));

  const comments: Comment[] = [];
  const commentCounts = divide(COMMENTS, posts.map((p) => p.appeal * popularity(random, 0.5)), sizes.map((s) => Math.min(MAX_COMMENTS, s.close * 2 + Math.floor(s.strangers / 8))));
  posts.forEach((post, i) => {
    if (commentCounts[i]) comments.push(...commentsOf(random, now, post, commentCounts[i], audiences[i], people, friends));
  });
  comments.sort((a, b) => a.at - b.at);
  const insertComment = inserter(db, "comments", ["id", "post_id", "parent_id", "author_id", "text", "created_at"]);
  comments.forEach((c, i) => {
    c.id = i + 1;
    insertComment(c.id, c.post.id, c.parent?.id ?? null, c.author.id, c.text, c.at);
  });

  const recentReactions: Reaction[] = [];
  const remember = (reaction: Reaction): void => {
    if (reaction.at > now - 30 * DAY) recentReactions.push(reaction);
  };

  const insertPostReaction = inserter(db, "post_reactions", ["post_id", "user_id", "kind", "created_at"]);
  const reactionCounts = divide(POST_REACTIONS, posts.map((p) => p.appeal), sizes.map((s) => s.close + s.strangers));
  posts.forEach((post, i) => {
    const { close, strangers } = audiences[i];
    const fromClose = Math.min(sizes[i].close, Math.max(Math.ceil(reactionCounts[i] * 0.8), reactionCounts[i] - strangers.length));
    const kinds = TONE_REACTIONS[post.card.story.tone ?? post.card.topic.tone];
    for (const person of [...random.sample(close, Math.min(fromClose, reactionCounts[i])), ...random.sample(strangers, Math.max(0, reactionCounts[i] - fromClose))]) {
      const kind = random.weighted(kinds);
      const at = later(random, post.at, now, 9 * DAY);
      insertPostReaction(post.id, person.id, kind, at);
      remember({ post, comment: null, person, kind, at });
    }
  });

  const insertCommentReaction = inserter(db, "comment_reactions", ["comment_id", "user_id", "kind", "created_at"]);
  const poolOf = (c: Comment) => audiences[c.post.id - 1].close;
  const likes = divide(COMMENT_REACTIONS, comments.map((c) => popularity(random, 1.2) * (c.parent ? 0.45 : 1) * (0.4 + Math.min(4, c.post.appeal)) * (c.author.id === DEMO_ID ? 2.5 : 1)), comments.map((c) => Math.floor(poolOf(c).length * 0.6)));
  comments.forEach((comment, i) => {
    if (!likes[i]) return;
    const tone = comment.post.card.story.tone ?? comment.post.card.topic.tone;
    for (const person of random.sample(poolOf(comment), likes[i] + 1).filter((p) => p !== comment.author).slice(0, likes[i])) {
      const kind = random.weighted<ReactionKind>(tone === "funny" ? [["haha", 50], ["like", 40], ["love", 10]] : tone === "sad" ? [["like", 50], ["care", 40], ["love", 10]] : [["like", 68], ["love", 26], ["haha", 6]]);
      const at = later(random, comment.at, now, 4 * DAY);
      insertCommentReaction(comment.id, person.id, kind, at);
      remember({ post: comment.post, comment, person, kind, at });
    }
  });
  return { comments, recentReactions };
};

/** Comments about the post itself first, then ones that fit its tone, then small talk. Questions get their answer from the author. */
const commentsOf = (random: Random, now: number, post: Post, count: number, { close, strangers }: { close: Person[]; strangers: Person[] }, people: Person[], friends: Friendships): Comment[] => {
  const { story, topic, language, comments: general } = post.card;
  const { toneComments, anyComments, replies, thanks, words } = TEXTS[language];
  const tone = toneComments[story.tone ?? topic.tone];
  const remarks = [
    ...random.shuffle([...random.shuffle(story.comments), ...random.sample(general, 3)]),
    ...random.shuffle([...random.sample(tone, 6), ...random.sample(general, 9), ...random.sample(anyComments, 6)]),
    ...random.shuffle([...tone, ...anyComments]),
  ];
  const crowd = [...random.sample(close, close.length), ...random.sample(strangers, 24)];
  const used = new Set<string>();
  const result: Comment[] = [];
  let next = 0;

  const add = (author: Person, text: string, at: number, parent: Comment | null): Comment => {
    const comment = { id: 0, post, parent, author, text, at };
    result.push(comment);
    return comment;
  };
  /** Words about the post keep their meaning, while names and places are those of the person speaking. */
  const voice = (author: Person): Slots => {
    const known = friends.of.get(author.id)!.filter((id) => id !== post.author.id);
    return { ...post.slots, city: author.city.name, place: random.pick(author.city.places), friend: known.length ? people[random.pick(known) - 1].firstName : post.slots.friend };
  };

  while (result.length < count) {
    const remark = remarks.shift();
    // Very busy posts run out of remarks; what is left becomes short answers between people.
    if (!remark) {
      const parent = random.pick(result.filter((c) => !c.parent));
      add(random.pick(crowd), random.pick(replies), later(random, parent.at, now, DAY), parent);
      continue;
    }
    if (used.has(remark)) continue;
    used.add(remark);
    const [question, answer] = remark.split(" => ");
    const author = crowd[next++ % crowd.length];
    const comment = add(author, fill(question, random, voice(author), words), later(random, post.at, now, 7 * DAY), null);
    if (answer && result.length < count && random.chance(0.88)) {
      const reply = add(post.author, fill(answer, random, post.slots, words), later(random, comment.at, now, 10 * HOUR), comment);
      if (result.length < count && random.chance(0.32)) add(author, random.pick(thanks), later(random, reply.at, now, 5 * HOUR), comment);
    } else if (!answer && result.length < count && random.chance(0.2)) {
      const responder = random.chance(0.6) ? post.author : random.pick(crowd);
      if (responder !== author) add(responder, random.pick(replies), later(random, comment.at, now, DAY + 30 * MINUTE), comment);
    }
  }
  return result;
};
