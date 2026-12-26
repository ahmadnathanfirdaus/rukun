import type { Database } from "bun:sqlite";
import type { NotificationKind, ReactionKind, UnreadCounts } from "rukun-contract";
import type { Cursor } from "../../shared/http/cursor.ts";
import { VISIBLE_POST } from "../../shared/visibility.ts";

export interface NewNotification {
  userId: number;
  actorId: number;
  kind: NotificationKind;
  reaction?: ReactionKind;
  postId?: number;
  commentId?: number;
  groupId?: number;
  eventId?: number;
  listingId?: number;
}
/** The newest notification of a group of similar ones. */
export interface NotificationRow {
  id: number;
  kind: NotificationKind;
  actorId: number;
  actorCount: number;
  reaction: ReactionKind | null;
  createdAt: number;
  unread: number;
  /** Post the notification leads to. */
  pageId: number | null;
  eventId: number | null;
  listingId: number | null;
  groupSlug: string | null;
  excerpt: string | null;
}

/**
 * Notifications of $viewer about things they can still see. Rows of one kind with the same target belong together.
 * post_share rows point to the new post, whose text says what the sharer added; their target is the original.
 */
const MINE = `with_dismissed AS (
  SELECT n.id, n.kind, n.actor_id, n.reaction, n.created_at, n.read_at, n.dismissed_at, n.event_id, n.listing_id,
    coalesce(n.group_id, p.group_id) AS group_id, c.text AS comment_text,
    CASE WHEN n.kind = 'post_share' AND p.author_id <> n.user_id THEN coalesce(p.shared_post_id, p.id) ELSE p.id END AS page_id,
    CASE n.kind
      WHEN 'post_reaction' THEN p.id
      WHEN 'post_comment' THEN p.id
      WHEN 'post_share' THEN CASE WHEN p.author_id = n.user_id THEN p.id ELSE coalesce(p.shared_post_id, p.id) END
      WHEN 'comment_reply' THEN coalesce(c.parent_id, c.id)
      WHEN 'comment_reaction' THEN c.id
      WHEN 'group_post' THEN coalesce(n.group_id, p.group_id)
      WHEN 'event_invite' THEN n.event_id
      WHEN 'event_cancelled' THEN n.event_id
      WHEN 'offer_received' THEN n.listing_id
      WHEN 'offer_accepted' THEN n.listing_id
      WHEN 'offer_declined' THEN n.listing_id
      WHEN 'offer_done' THEN n.listing_id
      ELSE n.actor_id
    END AS target
  FROM notifications n
  LEFT JOIN comments c ON c.id = n.comment_id
  LEFT JOIN posts p ON p.id = coalesce(n.post_id, c.post_id)
  WHERE n.user_id = $viewer AND (p.id IS NULL OR ${VISIBLE_POST})
),
mine AS (SELECT * FROM with_dismissed WHERE dismissed_at IS NULL)`;
/** The notification $id together with the older ones it stands for on the list. */
const SAME_LINE = `
  SELECT other.id FROM with_dismissed shown JOIN with_dismissed other ON other.kind = shown.kind AND other.target = shown.target
  WHERE shown.id = $id AND (other.created_at, other.id) <= (shown.created_at, shown.id)`;

const GROUPED = `WITH ${MINE},
  totals AS (
    SELECT kind, target, count(DISTINCT actor_id) AS actors, sum(read_at IS NULL) AS unread FROM mine GROUP BY kind, target
  ),
  ranked AS (
    SELECT *, row_number() OVER (PARTITION BY kind, target ORDER BY created_at DESC, id DESC) AS position FROM mine
  )
  SELECT r.id, r.kind, r.actor_id AS actorId, t.actors AS actorCount, r.reaction, r.created_at AS createdAt, t.unread > 0 AS unread,
    r.page_id AS pageId, r.event_id AS eventId, r.listing_id AS listingId, g.slug AS groupSlug,
    CASE r.kind
      WHEN 'post_reaction' THEN page.text
      WHEN 'post_share' THEN page.text
      WHEN 'group_post' THEN g.name
      WHEN 'event_invite' THEN e.title
      WHEN 'event_cancelled' THEN e.title
      ELSE coalesce(l.title, r.comment_text)
    END AS excerpt
  FROM ranked r
  JOIN totals t ON t.kind = r.kind AND t.target = r.target
  LEFT JOIN posts page ON page.id = r.page_id
  LEFT JOIN groups g ON g.id = r.group_id
  LEFT JOIN events e ON e.id = r.event_id
  LEFT JOIN listings l ON l.id = r.listing_id
  WHERE r.position = 1`;

export const createNotificationRepository = (db: Database) => ({
  list: (viewer: number, cursor: Cursor | null, limit: number): NotificationRow[] =>
    db.query<NotificationRow, Record<string, number>>(`${GROUPED}
      AND (r.created_at, r.id) < ($at, $id) ORDER BY r.created_at DESC, r.id DESC LIMIT $limit
    `).all({ viewer, limit, at: cursor?.at ?? Number.MAX_SAFE_INTEGER, id: cursor?.id ?? 0 }),
  /** null when a newer notification already stands for the same group. */
  find: (viewer: number, id: number): NotificationRow | null =>
    db.query<NotificationRow, Record<string, number>>(`${GROUPED} AND r.id = $id`).get({ viewer, id }),
  owns: (viewer: number, id: number): boolean =>
    db.query("SELECT 1 FROM notifications WHERE id = ? AND user_id = ?").get(id, viewer) !== null,

  add: (n: NewNotification, now: number): number =>
    db.query<{ id: number }, Record<string, string | number | null>>(`
      INSERT INTO notifications (user_id, actor_id, kind, reaction, post_id, comment_id, group_id, event_id, listing_id, created_at)
      VALUES ($userId, $actorId, $kind, $reaction, $postId, $commentId, $groupId, $eventId, $listingId, $now) RETURNING id
    `).get({
      userId: n.userId, actorId: n.actorId, kind: n.kind, reaction: n.reaction ?? null,
      postId: n.postId ?? null, commentId: n.commentId ?? null, groupId: n.groupId ?? null, eventId: n.eventId ?? null, listingId: n.listingId ?? null, now,
    })!.id,
  /** Returns false when this person had not reacted to it before. */
  changeReaction: (n: NewNotification): boolean =>
    db.query(`
      UPDATE notifications SET reaction = $reaction
      WHERE user_id = $userId AND actor_id = $actorId AND kind = $kind AND post_id IS $postId AND comment_id IS $commentId
    `).run({
      userId: n.userId, actorId: n.actorId, kind: n.kind, reaction: n.reaction ?? null, postId: n.postId ?? null, commentId: n.commentId ?? null,
    }).changes > 0,
  removeFromActor: (userId: number, actorId: number, kind: NotificationKind): void => {
    db.query("DELETE FROM notifications WHERE user_id = ? AND actor_id = ? AND kind = ?").run(userId, actorId, kind);
  },

  /** Marks the group this notification stands for, leaving out anything that arrived later. */
  markRead: (viewer: number, id: number, now: number): void => {
    db.query(`WITH ${MINE}
      UPDATE notifications SET read_at = $now WHERE read_at IS NULL AND id IN (${SAME_LINE})
    `).run({ viewer, id, now });
  },
  dismiss: (viewer: number, id: number, now: number): void => {
    db.query(`WITH ${MINE}
      UPDATE notifications SET dismissed_at = $now WHERE dismissed_at IS NULL AND id IN (${SAME_LINE})
    `).run({ viewer, id, now });
  },
  /** Brings back what was dismissed together with this one, but not what was dismissed before that. */
  restore: (viewer: number, id: number): void => {
    db.query(`WITH ${MINE}
      UPDATE notifications SET dismissed_at = NULL
      WHERE dismissed_at = (SELECT dismissed_at FROM notifications WHERE id = $id) AND id IN (${SAME_LINE})
    `).run({ viewer, id });
  },
  markAllRead: (viewer: number, now: number): void => {
    db.query("UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL").run(now, viewer);
  },
  markReadFromActor: (userId: number, actorId: number, kind: NotificationKind, now: number): void => {
    db.query("UPDATE notifications SET read_at = ? WHERE user_id = ? AND actor_id = ? AND kind = ? AND read_at IS NULL")
      .run(now, userId, actorId, kind);
  },

  /** Counts what the lists show: groups of notifications and conversations, not single rows. */
  unreadCounts: (viewer: number): UnreadCounts =>
    db.query<UnreadCounts, { viewer: number }>(`WITH ${MINE}
      SELECT
        (SELECT count(*) FROM (SELECT DISTINCT kind, target FROM mine WHERE read_at IS NULL AND target IS NOT NULL)) AS notifications,
        (SELECT count(*) FROM conversation_members m WHERE m.user_id = $viewer AND EXISTS (
          SELECT 1 FROM messages x
          WHERE x.conversation_id = m.conversation_id AND x.id > max(m.last_read_message_id, m.hidden_message_id) AND x.sender_id <> $viewer
        )) AS messages,
        (SELECT count(*) FROM friendships f
          WHERE (f.user_a = $viewer OR f.user_b = $viewer) AND f.requested_by <> $viewer AND f.accepted_at IS NULL) AS friendRequests
    `).get({ viewer })!,

  canSeePost: (viewer: number, postId: number): boolean =>
    db.query(`SELECT 1 FROM posts p WHERE p.id = $postId AND ${VISIBLE_POST}`).get({ viewer, postId }) !== null,
  friendsInGroup: (userId: number, groupId: number): number[] =>
    db.query<{ id: number }, [number, number]>(`
      SELECT m.user_id AS id FROM friends f JOIN group_members m ON m.user_id = f.friend_id
      WHERE f.user_id = ? AND m.group_id = ? AND m.role <> 'requested'
    `).all(userId, groupId).map((r) => r.id),
});
export type NotificationRepository = ReturnType<typeof createNotificationRepository>;
