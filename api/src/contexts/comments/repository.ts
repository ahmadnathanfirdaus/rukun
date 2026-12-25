import type { Database } from "bun:sqlite";
import type { ReactionSummary } from "rukun-contract";
import type { Cursor } from "../../shared/http/cursor.ts";
import { summarizeReactions } from "../reactions/summarize.ts";

export interface CommentRow {
  id: number;
  postId: number;
  parentId: number | null;
  authorId: number;
  text: string;
  createdAt: number;
  replyCount: number;
}
const SELECT = `
  SELECT c.id, c.post_id AS postId, c.parent_id AS parentId, c.author_id AS authorId, c.text, c.created_at AS createdAt,
    (SELECT count(*) FROM comments r WHERE r.parent_id = c.id) AS replyCount
  FROM comments c
`;
/** Sorts before every real comment, so the first page starts at the oldest. */
const OLDEST: Cursor = { at: Number.MIN_SAFE_INTEGER, id: 0 };

export const createCommentRepository = (db: Database) => ({
  /** Oldest first. Top-level comments when parentId is null, otherwise the replies to that comment. */
  list: (postId: number, parentId: number | null, cursor: Cursor | null, limit: number): CommentRow[] =>
    db.query<CommentRow, Record<string, number | null>>(`
      ${SELECT} WHERE c.post_id = $post AND c.parent_id IS $parent AND (c.created_at, c.id) > ($at, $id)
      ORDER BY c.created_at, c.id LIMIT $limit
    `).all({ post: postId, parent: parentId, limit, ...(cursor ?? OLDEST) }),

  find: (id: number): CommentRow | null => db.query<CommentRow, [number]>(`${SELECT} WHERE c.id = ?`).get(id),

  insert: (row: { postId: number; parentId: number | null; authorId: number; text: string; createdAt: number }): number =>
    db.query<{ id: number }, typeof row>(`
      INSERT INTO comments (post_id, parent_id, author_id, text, created_at)
      VALUES ($postId, $parentId, $authorId, $text, $createdAt) RETURNING id
    `).get(row)!.id,

  /** Replies go with it. */
  delete: (id: number): void => void db.query("DELETE FROM comments WHERE id = ?").run(id),

  reactions: (ids: number[], viewerId: number): Map<number, ReactionSummary> => summarizeReactions(db, "comment", ids, viewerId),
});
export type CommentRepository = ReturnType<typeof createCommentRepository>;
