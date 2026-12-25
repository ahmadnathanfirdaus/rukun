import type { Database } from "bun:sqlite";
import type { PostBackground } from "rukun-contract";
import { VISIBLE_STORY } from "../../shared/visibility.ts";

export interface StoryRow {
  id: number;
  authorId: number;
  mediaUrl: string | null;
  mediaId: number | null;
  text: string | null;
  background: PostBackground | null;
  createdAt: number;
  isSeen: number;
}
const SELECT = `
  SELECT s.id, s.author_id AS authorId, s.media_url AS mediaUrl, s.media_id AS mediaId, s.text, s.background, s.created_at AS createdAt,
    EXISTS (SELECT 1 FROM story_views v WHERE v.story_id = s.id AND v.user_id = $viewer) AS isSeen
  FROM stories s
`;

export const createStoryRepository = (db: Database) => ({
  /** Oldest first, the order in which they are watched. */
  active: (viewerId: number, now: number): StoryRow[] =>
    db.query<StoryRow, { viewer: number; now: number }>(`${SELECT} WHERE ${VISIBLE_STORY} ORDER BY s.created_at, s.id`).all({ viewer: viewerId, now }),

  findVisible: (id: number, viewerId: number, now: number): StoryRow | null =>
    db.query<StoryRow, { id: number; viewer: number; now: number }>(`${SELECT} WHERE s.id = $id AND ${VISIBLE_STORY}`).get({ id, viewer: viewerId, now }),

  insert: (row: { authorId: number; mediaUrl: string | null; mediaId: number | null; text: string | null; background: string | null; createdAt: number; expiresAt: number }): number =>
    db.query<{ id: number }, typeof row>(`
      INSERT INTO stories (author_id, media_url, media_id, text, background, created_at, expires_at)
      VALUES ($authorId, $mediaUrl, $mediaId, $text, $background, $createdAt, $expiresAt) RETURNING id
    `).get(row)!.id,

  markSeen: (id: number, viewerId: number): void =>
    void db.query("INSERT INTO story_views (story_id, user_id) VALUES (?, ?) ON CONFLICT DO NOTHING").run(id, viewerId),

  delete: (id: number): void => void db.query("DELETE FROM stories WHERE id = ?").run(id),
});
export type StoryRepository = ReturnType<typeof createStoryRepository>;
