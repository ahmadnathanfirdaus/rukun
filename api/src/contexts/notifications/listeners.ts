import type { AppEvents } from "../../shared/app-events.ts";
import type { NotificationService } from "./service.ts";

/** The only place where notifications are created: each one follows from something another context reported. */
export const listenForNotifications = (events: AppEvents, service: NotificationService): void => {
  events.on("friend.requested", ({ actorId, userId }) => service.notify({ kind: "friend_request", userId, actorId }));
  events.on("friend.accepted", ({ actorId, userId }) => {
    service.answerRequest(actorId, userId);
    service.notify({ kind: "friend_accepted", userId, actorId });
  });
  events.on("friend.removed", ({ actorId, userId }) => service.forgetRequest(actorId, userId));

  events.on("post.created", ({ actorId, postId, groupId }) => {
    if (!groupId) return;
    for (const userId of service.friendsInGroup(actorId, groupId)) service.notify({ kind: "group_post", userId, actorId, postId, groupId });
  });
  events.on("post.shared", ({ actorId, postId, originalAuthorId }) =>
    service.notify({ kind: "post_share", userId: originalAuthorId, actorId, postId }));
  events.on("post.reacted", ({ actorId, postId, authorId, reaction }) =>
    service.notify({ kind: "post_reaction", userId: authorId, actorId, postId, reaction }));

  events.on("comment.created", ({ actorId, commentId, postId, postAuthorId, parentAuthorId }) => {
    if (parentAuthorId) service.notify({ kind: "comment_reply", userId: parentAuthorId, actorId, postId, commentId });
    // Someone who wrote both the post and the comment only hears about the reply.
    if (parentAuthorId !== postAuthorId) service.notify({ kind: "post_comment", userId: postAuthorId, actorId, postId, commentId });
  });
  events.on("comment.reacted", ({ actorId, commentId, postId, authorId, reaction }) =>
    service.notify({ kind: "comment_reaction", userId: authorId, actorId, postId, commentId, reaction }));

  events.on("offer.made", ({ actorId, userId, listingId }) => service.notify({ kind: "offer_received", userId, actorId, listingId }));
  events.on("offer.answered", ({ actorId, userId, listingId, status }) => service.notify({ kind: `offer_${status}`, userId, actorId, listingId }));

  events.on("event.cancelled", ({ actorId, eventId, userIds }) => {
    for (const userId of userIds) service.notify({ kind: "event_cancelled", userId, actorId, eventId });
  });
};
