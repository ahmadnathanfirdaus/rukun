import type { Database } from "bun:sqlite";
import type { Notification, Page } from "rukun-contract";
import type { AppEvents } from "../../shared/app-events.ts";
import { toPage, type Cursor } from "../../shared/http/cursor.ts";
import { NotFound } from "../../shared/http/errors.ts";
import { loadPeople } from "../../shared/people.ts";
import type { RealtimeHub } from "../../shared/realtime/hub.ts";
import type { Counts } from "./counts.ts";
import type { NewNotification, NotificationRepository, NotificationRow } from "./repository.ts";

const EXCERPT_LENGTH = 100;

const toExcerpt = (text: string | null): string | null => {
  const characters = [...(text ?? "").replace(/\s+/g, " ").trim()];
  if (!characters.length) return null;
  return characters.length > EXCERPT_LENGTH ? `${characters.slice(0, EXCERPT_LENGTH).join("").trimEnd()}…` : characters.join("");
};

const hrefOf = (row: NotificationRow, username: string): string => {
  switch (row.kind) {
    case "friend_request":
    case "friend_accepted":
    case "birthday":
      return `/${username}`;
    case "group_post":
      return `/groups/${row.groupSlug}`;
    case "event_invite":
    case "event_cancelled":
      return `/events/${row.eventId}`;
    case "offer_received":
    case "offer_accepted":
    case "offer_declined":
    case "offer_done":
      return `/marketplace/${row.listingId}`;
    default:
      return `/posts/${row.pageId}`;
  }
};

interface Dependencies {
  db: Database;
  repository: NotificationRepository;
  counts: Counts;
  events: AppEvents;
  realtime: RealtimeHub;
  now: () => number;
}

export const createNotificationService = ({ db, repository, counts, events, realtime, now }: Dependencies) => {
  const toNotifications = (rows: NotificationRow[]): Notification[] => {
    const people = loadPeople(db, rows.map((r) => r.actorId));
    return rows.map((row) => {
      const actor = people.get(row.actorId)!;
      return {
        id: row.id, kind: row.kind, actor,
        otherCount: row.actorCount - 1,
        reaction: row.reaction,
        excerpt: toExcerpt(row.excerpt),
        href: hrefOf(row, actor.username),
        createdAt: new Date(row.createdAt).toISOString(),
        isRead: !row.unread,
      };
    });
  };

  const read = (userId: number, id: number): Notification | null => {
    const row = repository.find(userId, id);
    return row && toNotifications([row])[0];
  };
  /** Shows a stored notification in the open tabs of its receiver, and tells the other contexts. */
  const announce = (userId: number, id: number): void => {
    if (realtime.isConnected(userId)) {
      const notification = read(userId, id);
      if (notification) realtime.send([userId], { type: "notification.new", notification });
      counts.push([userId]);
    }
    events.emit({
      type: "notification.created", userId,
      read: () => {
        const notification = read(userId, id);
        return notification?.isRead ? null : notification;
      },
    });
  };

  return {
    list: (viewerId: number, cursor: Cursor | null, limit: number): Page<Notification> =>
      toPage(repository.list(viewerId, cursor, limit + 1), limit, (r) => ({ at: r.createdAt, id: r.id }), toNotifications),
    markRead: (viewerId: number, id: number): void => {
      if (!repository.owns(viewerId, id)) throw new NotFound();
      repository.markRead(viewerId, id, now());
      counts.push([viewerId]);
    },
    setDismissed: (viewerId: number, id: number, isDismissed: boolean): void => {
      if (!repository.owns(viewerId, id)) throw new NotFound();
      if (isDismissed) repository.dismiss(viewerId, id, now());
      else repository.restore(viewerId, id);
      counts.push([viewerId]);
    },
    markAllRead: (viewerId: number): void => {
      repository.markAllRead(viewerId, now());
      counts.push([viewerId]);
    },

    /** Skips people's own actions and posts the receiver cannot see. */
    notify: (n: NewNotification): void => {
      if (n.userId === n.actorId) return;
      if (n.postId && !repository.canSeePost(n.userId, n.postId)) return;
      // Changing a reaction, or taking it back and reacting again, should not ring twice.
      if (n.reaction && repository.changeReaction(n)) return;
      if (n.kind === "friend_request" || n.kind === "friend_accepted") repository.removeFromActor(n.userId, n.actorId, n.kind);
      announce(n.userId, repository.add(n, now()));
    },
    answerRequest: (receiverId: number, senderId: number): void => {
      repository.markReadFromActor(receiverId, senderId, "friend_request", now());
      counts.push([receiverId]);
    },
    forgetRequest: (a: number, b: number): void => {
      repository.removeFromActor(a, b, "friend_request");
      repository.removeFromActor(b, a, "friend_request");
      counts.push([a, b]);
    },
    friendsInGroup: repository.friendsInGroup,
  };
};
export type NotificationService = ReturnType<typeof createNotificationService>;
