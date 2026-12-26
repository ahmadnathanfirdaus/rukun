import type { Database } from "bun:sqlite";
import type { NotificationKind, ReactionKind } from "rukun-contract";
import type { Random } from "../src/contexts/media/generated/random.ts";
import { DAY, HOUR, localTime, MINUTE } from "./clock.ts";
import type { HostedEvent } from "./events.ts";
import type { Friendships } from "./friendships.ts";
import { inserter } from "./insert.ts";
import type { SeededOffer } from "./offers.ts";
import { DEMO_ID, type Person } from "./people.ts";
import type { Post } from "./posts.ts";
import type { Responses } from "./responses.ts";

const DEMO_UNREAD = 25;
/** Enough for "Rina and 23 others", without storing every single reaction. */
const ROWS_PER_TARGET = 24;
const ROWS_PER_PERSON = 9;

interface Notice {
  userId: number;
  actorId: number;
  kind: NotificationKind;
  at: number;
  /** Notices of one kind about the same thing are shown as one. */
  target: number;
  reaction?: ReactionKind;
  postId?: number;
  commentId?: number;
  groupId?: number;
  eventId?: number;
  listingId?: number;
}

/** Builds notifications from what really happened in the data, just as the app does while running. */
export const seedNotifications = (
  db: Database, random: Random, now: number, people: Person[], friends: Friendships, posts: Post[], { comments, recentReactions }: Responses, events: HostedEvent[], offers: SeededOffer[],
): void => {
  const since = now - 30 * DAY;
  const notices = new Map<number, Notice[]>(people.map((p) => [p.id, []]));
  const notify = (notice: Notice): void => {
    if (notice.userId !== notice.actorId && notice.at > since) notices.get(notice.userId)!.push(notice);
  };

  for (const { from, to, at } of friends.waiting) notify({ userId: to, actorId: from, kind: "friend_request", at, target: from });
  for (const { from, to, at } of friends.accepted) notify({ userId: from, actorId: to, kind: "friend_accepted", at, target: to });
  for (const { post, comment, person, kind, at } of recentReactions) {
    if (comment) notify({ userId: comment.author.id, actorId: person.id, kind: "comment_reaction", reaction: kind, postId: post.id, commentId: comment.id, at, target: comment.id });
    else notify({ userId: post.author.id, actorId: person.id, kind: "post_reaction", reaction: kind, postId: post.id, at, target: post.id });
  }
  for (const { id, post, parent, author, at } of comments) {
    if (parent) notify({ userId: parent.author.id, actorId: author.id, kind: "comment_reply", postId: post.id, commentId: id, at, target: parent.id });
    if (parent?.author !== post.author) notify({ userId: post.author.id, actorId: author.id, kind: "post_comment", postId: post.id, commentId: id, at, target: post.id });
  }
  for (const post of posts) {
    // The original author only hears about shares they can open.
    if (post.sharedPost && (post.audience === "public" || friends.are(post.author.id, post.sharedPost.author.id))) {
      notify({ userId: post.sharedPost.author.id, actorId: post.author.id, kind: "post_share", postId: post.id, at: post.at, target: post.sharedPost.id });
    }
    if (post.group && post.at > since) {
      for (const member of post.group.members) if (friends.are(member.id, post.author.id)) notify({ userId: member.id, actorId: post.author.id, kind: "group_post", postId: post.id, groupId: post.group.id, at: post.at, target: post.group.id });
    }
  }
  for (const { id, host, startsAt, cancelledAt, guests: answered } of events) {
    if (startsAt < now) continue;
    if (cancelledAt !== null) {
      for (const guest of answered) notify({ userId: guest, actorId: host.id, kind: "event_cancelled", eventId: id, at: cancelledAt, target: id });
      continue;
    }
    // Friends of the demo user invite them first, so there is always an open invitation.
    const guests = random.sample(friends.of.get(host.id)!, 12);
    for (const guest of new Set(friends.are(host.id, DEMO_ID) ? [DEMO_ID, ...guests] : guests)) {
      notify({ userId: guest, actorId: host.id, kind: "event_invite", eventId: id, at: Math.floor(now - random.between(0.2, 6) * DAY), target: id });
    }
  }
  for (const { listingId, sellerId, buyerId, status, createdAt, answeredAt, doneAt } of offers) {
    const about = { listingId, target: listingId };
    notify({ ...about, userId: sellerId, actorId: buyerId, kind: "offer_received", at: createdAt });
    if (status === "accepted" || status === "done") notify({ ...about, userId: buyerId, actorId: sellerId, kind: "offer_accepted", at: answeredAt! });
    if (status === "declined") notify({ ...about, userId: buyerId, actorId: sellerId, kind: "offer_declined", at: answeredAt! });
    if (status === "done") notify({ ...about, userId: buyerId, actorId: sellerId, kind: "offer_done", at: doneAt! });
  }
  const morning = Math.min(localTime(now, 0, 7), now - 5 * MINUTE);
  const today = db.query<{ id: number }, [string]>("SELECT id FROM users WHERE substr(birthday, 6) = ?").all(new Date(localTime(now, 0, 12)).toISOString().slice(5, 10));
  for (const { id } of today) for (const friend of friends.of.get(id)!) notify({ userId: friend, actorId: id, kind: "birthday", at: morning, target: id });

  const chosen: (Notice & { isRead: boolean })[] = [];
  for (const [userId, list] of notices) {
    list.sort((a, b) => b.at - a.at);
    if (userId !== DEMO_ID) {
      const unread = random.int(0, 5);
      chosen.push(...list.slice(0, ROWS_PER_PERSON).map((n, i) => ({ ...n, isRead: i >= unread })));
      continue;
    }
    const unread = unreadOfDemo(list);
    const rows = new Map<string, number>();
    const read = list.filter((n) => {
      const key = `${n.kind}:${n.target}`;
      rows.set(key, (rows.get(key) ?? 0) + 1);
      return !unread.has(n) && rows.get(key)! <= ROWS_PER_TARGET;
    });
    chosen.push(...[...unread].map((n) => ({ ...n, isRead: false })), ...read.map((n) => ({ ...n, isRead: true })));
  }

  const insert = inserter(db, "notifications", ["user_id", "actor_id", "kind", "reaction", "post_id", "comment_id", "group_id", "event_id", "listing_id", "created_at", "read_at"]);
  for (const n of chosen.sort((a, b) => a.at - b.at)) {
    insert(n.userId, n.actorId, n.kind, n.reaction ?? null, n.postId ?? null, n.commentId ?? null, n.groupId ?? null, n.eventId ?? null, n.listingId ?? null, n.at, n.isRead ? Math.min(now, n.at + HOUR) : null);
  }
};

/** The newest notice of 25 different things, with at least one of every kind. Expects the newest first. */
const unreadOfDemo = (list: Notice[]): Set<Notice> => {
  const newest = new Map<string, Notice>();
  for (const n of list) if (!newest.has(`${n.kind}:${n.target}`)) newest.set(`${n.kind}:${n.target}`, n);
  const candidates = [...newest.values()];
  const firstOfKind = new Map(candidates.toReversed().map((n) => [n.kind, n]));
  const result = new Set(firstOfKind.values());
  for (const n of candidates) if (result.size < DEMO_UNREAD) result.add(n);
  return result;
};
