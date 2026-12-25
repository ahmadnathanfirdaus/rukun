import type { Database } from "bun:sqlite";
import type { Audience } from "rukun-contract";
import type { Cursor } from "../../shared/http/cursor.ts";
import { VISIBLE_POST } from "../../shared/visibility.ts";
import type { PostDraft } from "./model.ts";

/** Sorts after every real post, so the first page starts at the newest. */
const NEWEST: Cursor = { at: Number.MAX_SAFE_INTEGER, id: 0 };

/** Every list is read from the newest post down and returns the positions of the posts. */
interface Slice {
  viewer: number;
  cursor: Cursor | null;
  limit: number;
}
const bind = ({ viewer, cursor, limit }: Slice) => ({ viewer, limit, ...(cursor ?? NEWEST) });
const slice = (condition: string, posts = "posts p"): string => `
  SELECT p.id, p.created_at AS at FROM ${posts}
  WHERE (p.created_at, p.id) < ($at, $id) AND ${condition} AND ${VISIBLE_POST}
  ORDER BY p.created_at DESC, p.id DESC LIMIT $limit
`;

const FROM_CONNECTIONS = `(
  p.author_id = $viewer
  OR p.author_id IN (SELECT friend_id FROM friends WHERE user_id = $viewer)
  OR p.group_id IN (SELECT group_id FROM group_members WHERE user_id = $viewer AND role <> 'requested')
)`;
/** A fixed share of the public posts, chosen by id so that paging never shifts. */
const DISCOVERED = "(p.audience = 'public' AND p.group_id IS NULL AND p.id % $everyNth = 0)";

export interface PostState {
  text: string;
  audience: Audience;
  background: string | null;
  isShare: number;
  mediaCount: number;
}

export const createPostRepository = (db: Database) => ({
  /**
   * Walks from the cursor to older posts and stops as soon as the page is full. The index is named because
   * SQLite would otherwise collect every matching post through other indexes and sort them all.
   */
  feed: (page: Slice, everyNth: number): Cursor[] =>
    db.query<Cursor, Record<string, number>>(slice(`(${FROM_CONNECTIONS} OR ${DISCOVERED})`, "posts p INDEXED BY posts_recent"))
      .all({ ...bind(page), everyNth }),

  /** Group posts stay in their group and are not repeated on the profile. */
  byAuthor: (authorId: number, page: Slice): Cursor[] =>
    db.query<Cursor, Record<string, number>>(slice("p.author_id = $author AND p.group_id IS NULL")).all({ ...bind(page), author: authorId }),

  inGroup: (groupId: number, page: Slice): Cursor[] =>
    db.query<Cursor, Record<string, number>>(slice("p.group_id = $group")).all({ ...bind(page), group: groupId }),

  /** Sorted by the moment of saving instead of the age of the post. */
  saved: (page: Slice): Cursor[] =>
    db.query<Cursor, Record<string, number>>(`
      SELECT p.id, s.saved_at AS at FROM saved_posts s JOIN posts p ON p.id = s.post_id
      WHERE s.user_id = $viewer AND (s.saved_at, p.id) < ($at, $id) AND ${VISIBLE_POST}
      ORDER BY s.saved_at DESC, p.id DESC LIMIT $limit
    `).all(bind(page)),

  countConnections: (userId: number): number =>
    db.query<{ total: number }, { user: number }>(`
      SELECT (SELECT count(*) FROM friends WHERE user_id = $user)
        + (SELECT count(*) FROM group_members WHERE user_id = $user AND role <> 'requested') AS total
    `).get({ user: userId })!.total,

  userId: (username: string): number | null =>
    db.query<{ id: number }, [string]>("SELECT id FROM users WHERE username = ?").get(username)?.id ?? null,

  /** The role is null for people without any relation to the group. */
  group: (slug: string, userId: number): { id: number; isPrivate: number; role: string | null } | null =>
    db.query<{ id: number; isPrivate: number; role: string | null }, { slug: string; user: number }>(`
      SELECT g.id, g.is_private AS isPrivate, m.role
      FROM groups g LEFT JOIN group_members m ON m.group_id = g.id AND m.user_id = $user
      WHERE g.slug = $slug
    `).get({ slug, user: userId }),

  isGroupAdmin: (groupId: number, userId: number): boolean =>
    db.query("SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ? AND role = 'admin'").get(groupId, userId) !== null,

  /** The post behind a share, or the post itself. null when the original was deleted. */
  originalId: (postId: number): number | null =>
    db.query<{ id: number | null }, [number]>(
      "SELECT CASE WHEN is_share = 1 OR shared_post_id IS NOT NULL THEN shared_post_id ELSE id END AS id FROM posts WHERE id = ?",
    ).get(postId)?.id ?? null,

  /** Readable by everyone: a public post, or any post in an open group. */
  isPublic: (postId: number): boolean =>
    db.query(`
      SELECT 1 FROM posts p LEFT JOIN groups g ON g.id = p.group_id
      WHERE p.id = ? AND CASE WHEN p.group_id IS NULL THEN p.audience = 'public' ELSE g.is_private = 0 END
    `).get(postId) !== null,

  /** How many of these are pictures or videos of the author that are not used by a post or a listing yet. */
  countFreeMedia: (ids: number[], ownerId: number): number =>
    db.query<{ total: number }, { ids: string; owner: number }>(`
      SELECT count(*) AS total FROM media m
      WHERE m.id IN (SELECT value FROM json_each($ids)) AND m.owner_id = $owner AND m.kind IN ('image', 'video')
        AND m.id NOT IN (SELECT media_id FROM post_media) AND m.id NOT IN (SELECT media_id FROM listing_media)
    `).get({ ids: JSON.stringify(ids), owner: ownerId })!.total,

  insert: db.transaction((draft: PostDraft, place: { authorId: number; groupId: number | null; createdAt: number }): number => {
    const { id } = db.query<{ id: number }, Record<string, string | number | null>>(`
      INSERT INTO posts (author_id, group_id, shared_post_id, is_share, audience, text, background, feeling, location, created_at)
      VALUES ($authorId, $groupId, $sharedPostId, $isShare, $audience, $text, $background, $feeling, $location, $createdAt)
      RETURNING id
    `).get({
      ...place, sharedPostId: draft.sharedPostId, isShare: draft.sharedPostId ? 1 : 0, audience: draft.audience, text: draft.text,
      background: draft.background, feeling: draft.feeling, location: draft.location,
    })!;
    const attach = db.query("INSERT INTO post_media (post_id, position, media_id) VALUES (?, ?, ?)");
    draft.mediaIds.forEach((mediaId, position) => attach.run(id, position, mediaId));
    return id;
  }),

  state: (postId: number): PostState | null =>
    db.query<PostState, [number]>(`
      SELECT text, audience, background, is_share AS isShare,
        (SELECT count(*) FROM post_media WHERE post_id = posts.id) AS mediaCount
      FROM posts WHERE id = ?
    `).get(postId),

  update: (postId: number, text: string, audience: Audience, editedAt: number | null): void =>
    void db.query("UPDATE posts SET text = $text, audience = $audience, edited_at = coalesce($editedAt, edited_at) WHERE id = $id")
      .run({ id: postId, text, audience, editedAt }),

  delete: (postId: number): void => void db.query("DELETE FROM posts WHERE id = ?").run(postId),

  save: (userId: number, postId: number, at: number): void =>
    void db.query("INSERT INTO saved_posts (user_id, post_id, saved_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING").run(userId, postId, at),
  unsave: (userId: number, postId: number): void =>
    void db.query("DELETE FROM saved_posts WHERE user_id = ? AND post_id = ?").run(userId, postId),
});
export type PostRepository = ReturnType<typeof createPostRepository>;
