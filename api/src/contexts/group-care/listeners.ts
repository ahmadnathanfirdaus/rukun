import type { AppEvents } from "../../shared/app-events.ts";
import type { GroupCareRepository } from "./repository.ts";

/** Keeps the log of a group, and closes reports about posts that leave it. */
export const listenForGroupCare = (events: AppEvents, repository: GroupCareRepository, now: () => number): void => {
  events.on("group.changed", ({ groupId, kind, actorId, subjectId }) => repository.addLog(groupId, kind, actorId, subjectId ?? null, now()));
  events.on("post.leaving_group", ({ groupId, postId, actorId, authorId }) => {
    const byAdmin = actorId !== authorId;
    repository.closeReports(postId, "removed", byAdmin ? actorId : null, now());
    if (byAdmin) events.emit({ type: "group.changed", kind: "post_removed", groupId, actorId, subjectId: authorId });
  });
};
