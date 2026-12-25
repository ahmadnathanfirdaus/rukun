import type { Comment, Page, UserSummary } from "rukun-contract";
import type { AppEvents } from "../../shared/app-events.ts";
import { toPage, type Cursor } from "../../shared/http/cursor.ts";
import { Forbidden, ValidationFailed } from "../../shared/http/errors.ts";
import { createReader } from "../../shared/validation.ts";
import type { PostAccess } from "../posts/access.ts";
import { NO_REACTIONS } from "../reactions/summarize.ts";
import type { CommentAccess } from "./access.ts";
import type { CommentRepository, CommentRow } from "./repository.ts";

const MAX_TEXT = 2000;

interface Options {
  repository: CommentRepository;
  requirePost: PostAccess;
  requireComment: CommentAccess;
  loadPeople: (ids: number[]) => Map<number, UserSummary>;
  events: AppEvents;
  now: () => number;
}

export const createCommentService = ({ repository, requirePost, requireComment, loadPeople, events, now }: Options) => {
  const toComments = (rows: CommentRow[], viewerId: number, postAuthorId: number): Comment[] => {
    const people = loadPeople(rows.map((r) => r.authorId));
    const reactions = repository.reactions(rows.map((r) => r.id), viewerId);
    return rows.map(({ authorId, createdAt, ...row }) => ({
      ...row,
      author: people.get(authorId)!,
      createdAt: new Date(createdAt).toISOString(),
      reactions: reactions.get(row.id) ?? NO_REACTIONS,
      canDelete: viewerId === authorId || viewerId === postAuthorId,
    }));
  };

  return {
    list: (postId: number, viewerId: number, parentId: number | null, page: { cursor: Cursor | null; limit: number }): Page<Comment> => {
      const post = requirePost(postId, viewerId);
      const rows = repository.list(postId, parentId, page.cursor, page.limit + 1);
      return toPage(rows, page.limit, (r) => ({ at: r.createdAt, id: r.id }), (visible) => toComments(visible, viewerId, post.authorId));
    },

    create: (postId: number, viewerId: number, input: Record<string, unknown>): Comment => {
      const post = requirePost(postId, viewerId);
      const reader = createReader(input);
      const text = reader.text("text", { max: MAX_TEXT });
      const repliedId = reader.id("parentId");
      reader.done();
      const replied = repliedId === null ? null : repository.find(repliedId);
      if (repliedId !== null && replied?.postId !== postId) throw new ValidationFailed({ parentId: "invalid" });

      const commentId = repository.insert({
        postId, authorId: viewerId, text, createdAt: now(),
        // Replies to a reply join the same thread, which keeps nesting at one level.
        parentId: replied && (replied.parentId ?? replied.id),
      });
      events.emit({
        type: "comment.created", actorId: viewerId, commentId, postId, postAuthorId: post.authorId,
        // The person being answered, who may have written a reply themselves.
        parentAuthorId: replied?.authorId ?? null,
      });
      return toComments([repository.find(commentId)!], viewerId, post.authorId)[0];
    },

    delete: (commentId: number, viewerId: number): void => {
      const comment = requireComment(commentId, viewerId);
      if (viewerId !== comment.authorId && viewerId !== comment.postAuthorId) throw new Forbidden();
      repository.delete(commentId);
    },
  };
};
export type CommentService = ReturnType<typeof createCommentService>;
