import type { CreateModule } from "../../shared/module.ts";
import { loadPeople } from "../../shared/people.ts";
import { createCommentAccess } from "../comments/access.ts";
import { createPostAccess } from "../posts/access.ts";
import { reactionRoutes } from "./handler.ts";
import { createReactionRepository } from "./repository.ts";
import { createReactionService } from "./service.ts";

export const createReactionsModule: CreateModule = ({ db, events, now }) => {
  const shared = { loadPeople: (ids: number[]) => loadPeople(db, ids), now };
  return reactionRoutes(
    createReactionService({
      ...shared,
      repository: createReactionRepository(db, "post"),
      requireVisible: createPostAccess(db),
      onReacted: (post, actorId, reaction) =>
        events.emit({ type: "post.reacted", actorId, postId: post.id, authorId: post.authorId, reaction }),
    }),
    createReactionService({
      ...shared,
      repository: createReactionRepository(db, "comment"),
      requireVisible: createCommentAccess(db),
      onReacted: (comment, actorId, reaction) =>
        events.emit({ type: "comment.reacted", actorId, commentId: comment.id, postId: comment.postId, authorId: comment.authorId, reaction }),
    }),
  );
};
