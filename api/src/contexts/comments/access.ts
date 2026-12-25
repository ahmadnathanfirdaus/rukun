import type { Database } from "bun:sqlite";
import { NotFound } from "../../shared/http/errors.ts";
import { VISIBLE_POST } from "../../shared/visibility.ts";

export interface VisibleComment {
  id: number;
  postId: number;
  authorId: number;
  postAuthorId: number;
}

/** Looks a comment up on behalf of the viewer. A comment is as visible as its post. */
export const createCommentAccess = (db: Database) => (commentId: number, viewerId: number): VisibleComment => {
  const comment = db.query<VisibleComment, { id: number; viewer: number }>(`
    SELECT c.id, c.post_id AS postId, c.author_id AS authorId, p.author_id AS postAuthorId
    FROM comments c JOIN posts p ON p.id = c.post_id
    WHERE c.id = $id AND ${VISIBLE_POST}
  `).get({ id: commentId, viewer: viewerId });
  if (!comment) throw new NotFound();
  return comment;
};
export type CommentAccess = ReturnType<typeof createCommentAccess>;
