import type { Database } from "bun:sqlite";
import type { Cursor } from "../../shared/http/cursor.ts";
import { VISIBLE_POST } from "../../shared/visibility.ts";
import { containsPattern, laterWordPattern, prefixPattern } from "./like.ts";

/** A result and its place in the order. */
export interface FoundRow {
  id: number;
  rank: number;
}
type Values = Record<string, string | number | null>;

const position = (cursor: Cursor | null) => ({ at: cursor?.at ?? null, id: cursor?.id ?? null });
const patterns = (text: string) => ({ contains: containsPattern(text), prefix: prefixPattern(text), word: laterWordPattern(text) });

export const createSearchRepository = (db: Database) => ({
  /** Names with a word that starts with the text come first, and friends come first among those. The name after that is looked up from the cursor. */
  people: (text: string, viewerId: number, cursor: Cursor | null, limit: number): FoundRow[] =>
    db.query<FoundRow, Values>(`
      SELECT id, rank FROM (
        SELECT u.id, u.name,
          2 * (u.name LIKE $prefix ESCAPE '\\' OR u.name LIKE $word ESCAPE '\\' OR u.username LIKE $prefix ESCAPE '\\') + (f.user_a IS NOT NULL) AS rank
        FROM users u
        LEFT JOIN friendships f
          ON f.user_a = min(u.id, $viewer) AND f.user_b = max(u.id, $viewer) AND f.accepted_at IS NOT NULL
        WHERE u.name LIKE $contains ESCAPE '\\' OR u.username LIKE $contains ESCAPE '\\'
      )
      WHERE $at IS NULL OR (-rank, name COLLATE NOCASE, id) > (-$at, (SELECT name FROM users WHERE id = $id), $id)
      ORDER BY rank DESC, name COLLATE NOCASE, id LIMIT $limit
    `).all({ viewer: viewerId, limit, ...position(cursor), ...patterns(text) }),

  /** Names with a word that starts with the text, then the largest groups. */
  groups: (text: string, cursor: Cursor | null, limit: number): FoundRow[] =>
    db.query<FoundRow, Values>(`
      SELECT id, rank FROM (
        SELECT g.id, 1000000000 * (g.name LIKE $prefix ESCAPE '\\' OR g.name LIKE $word ESCAPE '\\')
          + (SELECT count(*) FROM group_members m WHERE m.group_id = g.id AND m.role <> 'requested') AS rank
        FROM groups g WHERE g.name LIKE $contains ESCAPE '\\'
      )
      WHERE $at IS NULL OR (-rank, id) > (-$at, $id)
      ORDER BY rank DESC, id LIMIT $limit
    `).all({ limit, ...position(cursor), ...patterns(text) }),

  /** Newest first. Walks back from the cursor and stops once the page is full. */
  posts: (text: string, viewerId: number, cursor: Cursor | null, limit: number): FoundRow[] =>
    db.query<FoundRow, Values>(`
      SELECT p.id, p.created_at AS rank FROM posts p INDEXED BY posts_recent
      WHERE (p.created_at, p.id) < ($at, $id) AND p.text LIKE $contains ESCAPE '\\' AND ${VISIBLE_POST}
      ORDER BY p.created_at DESC, p.id DESC LIMIT $limit
    `).all({ viewer: viewerId, limit, at: cursor?.at ?? Number.MAX_SAFE_INTEGER, id: cursor?.id ?? 0, contains: containsPattern(text) }),
});
export type SearchRepository = ReturnType<typeof createSearchRepository>;
