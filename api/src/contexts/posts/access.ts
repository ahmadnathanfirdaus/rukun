import type { Database } from "bun:sqlite";
import { NotFound } from "../../shared/http/errors.ts";
import { VISIBLE_POST } from "../../shared/visibility.ts";

export interface VisiblePost {
  id: number;
  authorId: number;
  groupId: number | null;
}

/**
 * Looks a post up on behalf of the viewer. Hidden posts fail exactly like missing ones, so their existence stays secret.
 * Everything attached to a post (comments, reactions, saves) goes through here first.
 */
export const createPostAccess = (db: Database) => (postId: number, viewerId: number): VisiblePost => {
  const post = db.query<VisiblePost, { id: number; viewer: number }>(
    `SELECT p.id, p.author_id AS authorId, p.group_id AS groupId FROM posts p WHERE p.id = $id AND ${VISIBLE_POST}`,
  ).get({ id: postId, viewer: viewerId });
  if (!post) throw new NotFound();
  return post;
};
export type PostAccess = ReturnType<typeof createPostAccess>;
