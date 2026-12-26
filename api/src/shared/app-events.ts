import type { GroupLogKind, Notification, ReactionKind } from "rukun-contract";

/** Things that happened in one context and may interest another. Notifications are built from these. */
export type AppEvent =
  | { type: "friend.requested"; actorId: number; userId: number }
  | { type: "friend.accepted"; actorId: number; userId: number }
  /** The request was withdrawn or declined, or the friendship ended. */
  | { type: "friend.removed"; actorId: number; userId: number }
  | { type: "post.created"; actorId: number; postId: number; groupId: number | null }
  | { type: "post.shared"; actorId: number; postId: number; originalAuthorId: number }
  | { type: "post.reacted"; actorId: number; postId: number; authorId: number; reaction: ReactionKind }
  | { type: "comment.created"; actorId: number; commentId: number; postId: number; postAuthorId: number; parentAuthorId: number | null }
  | { type: "comment.reacted"; actorId: number; commentId: number; postId: number; authorId: number; reaction: ReactionKind }
  /** `userIds` had answered that they are going or interested. */
  | { type: "event.cancelled"; actorId: number; eventId: number; userIds: number[] }
  /** An admin decided something about a group, or about somebody in it. */
  | { type: "group.changed"; kind: GroupLogKind; groupId: number; actorId: number; subjectId?: number }
  /** An admin does not want this post in the group. The posts context deletes it. */
  | { type: "post.rejected"; actorId: number; postId: number }
  /** Sent right before a post of a group is deleted, by its author or by an admin. */
  | { type: "post.leaving_group"; actorId: number; postId: number; authorId: number; groupId: number }
  | { type: "offer.made"; actorId: number; userId: number; listingId: number }
  | { type: "offer.answered"; actorId: number; userId: number; listingId: number; status: "accepted" | "declined" | "done" }
  /** Not sent again when the same message arrives twice. */
  | { type: "message.sent"; senderId: number; conversationId: number; messageId: number; receiverIds: number[] }
  /** `read` returns it as this person may see it now, or null when it is gone, hidden, or already read. */
  | { type: "notification.created"; userId: number; read: () => Notification | null }
  /** Something that showed these files is gone. They are deleted when nothing else uses them. */
  | { type: "media.released"; urls: string[] };

export interface AppEvents {
  emit(event: AppEvent): void;
  on<T extends AppEvent["type"]>(type: T, listener: (event: Extract<AppEvent, { type: T }>) => void): void;
}

/** Listeners run right away, in order. One that fails is logged and does not undo the action itself. */
export const createAppEvents = (): AppEvents => {
  const listeners = new Map<string, ((event: any) => void)[]>();
  return {
    emit(event) {
      for (const listener of listeners.get(event.type) ?? []) {
        try {
          listener(event);
        } catch (error) {
          console.error(error);
        }
      }
    },
    on(type, listener) {
      listeners.set(type, [...(listeners.get(type) ?? []), listener]);
    },
  };
};
