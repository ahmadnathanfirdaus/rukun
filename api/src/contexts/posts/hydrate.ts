import type { Database } from "bun:sqlite";
import type { Audience, Feeling, MediaItem, Post, PostBackground, ReactionSummary, UserSummary } from "rukun-contract";
import { MEDIA_COLUMNS, toMediaItem, type MediaRow } from "../../shared/media.ts";
import { loadPeople } from "../../shared/people.ts";
import { VISIBLE_POST } from "../../shared/visibility.ts";
import { NO_REACTIONS, summarizeReactions } from "../reactions/summarize.ts";

interface PostRow {
  id: number;
  author_id: number;
  shared_post_id: number | null;
  is_share: number;
  audience: Audience;
  text: string;
  background: PostBackground | null;
  feeling: Feeling | null;
  location: string | null;
  created_at: number;
  edited_at: number | null;
  group_slug: string | null;
  group_name: string | null;
  comment_count: number;
  share_count: number;
  is_saved: number;
  is_group_admin: number;
}

const loadVisible = (db: Database, ids: number[], viewerId: number): Map<number, PostRow> => {
  if (!ids.length) return new Map();
  const rows = db.query<PostRow, { ids: string; viewer: number }>(`
    SELECT p.id, p.author_id, p.shared_post_id, p.is_share, p.audience, p.text, p.background, p.feeling, p.location,
      p.created_at, p.edited_at, home.slug AS group_slug, home.name AS group_name,
      (SELECT count(*) FROM comments c WHERE c.post_id = p.id) AS comment_count,
      (SELECT count(*) FROM posts s WHERE s.shared_post_id = p.id) AS share_count,
      EXISTS (SELECT 1 FROM saved_posts s WHERE s.user_id = $viewer AND s.post_id = p.id) AS is_saved,
      EXISTS (SELECT 1 FROM group_members a WHERE a.group_id = p.group_id AND a.user_id = $viewer AND a.role = 'admin') AS is_group_admin
    FROM posts p LEFT JOIN groups home ON home.id = p.group_id
    WHERE p.id IN (SELECT value FROM json_each($ids)) AND ${VISIBLE_POST}
  `).all({ ids: JSON.stringify(ids), viewer: viewerId });
  return new Map(rows.map((r) => [r.id, r]));
};

const loadPostMedia = (db: Database, postIds: number[]): Map<number, MediaItem[]> => {
  const rows = db.query<MediaRow & { postId: number }, [string]>(`
    SELECT pm.post_id AS postId, ${MEDIA_COLUMNS}
    FROM post_media pm JOIN media m ON m.id = pm.media_id
    WHERE pm.post_id IN (SELECT value FROM json_each(?))
    ORDER BY pm.post_id, pm.position
  `).all(JSON.stringify(postIds));
  const byPost = new Map<number, MediaItem[]>();
  for (const row of rows) byPost.set(row.postId, [...(byPost.get(row.postId) ?? []), toMediaItem(row)]);
  return byPost;
};

interface Details {
  people: Map<number, UserSummary>;
  media: Map<number, MediaItem[]>;
  reactions: Map<number, ReactionSummary>;
  viewerId: number;
}
const toPost = (row: PostRow, shared: Post["shared"], { people, media, reactions, viewerId }: Details): Post => ({
  id: row.id,
  author: people.get(row.author_id)!,
  audience: row.audience,
  text: row.text,
  background: row.background,
  feeling: row.feeling,
  location: row.location,
  media: media.get(row.id) ?? [],
  group: row.group_slug !== null && row.group_name !== null ? { slug: row.group_slug, name: row.group_name } : null,
  shared,
  createdAt: new Date(row.created_at).toISOString(),
  editedAt: row.edited_at === null ? null : new Date(row.edited_at).toISOString(),
  reactions: reactions.get(row.id) ?? NO_REACTIONS,
  commentCount: row.comment_count,
  shareCount: row.share_count,
  isSaved: row.is_saved === 1,
  isMine: row.author_id === viewerId,
  canDelete: row.author_id === viewerId || row.is_group_admin === 1,
});

/**
 * See Dependencies.hydratePosts. Owned by the posts context.
 * Runs the same handful of queries no matter how many posts are asked for.
 */
export const createPostHydrator = (db: Database) => (ids: number[], viewerId: number): Post[] => {
  const posts = loadVisible(db, ids, viewerId);
  if (!posts.size) return [];
  const originals = loadVisible(db, [...posts.values()].flatMap((p) => p.shared_post_id ?? []), viewerId);

  const rows = [...posts.values(), ...originals.values()];
  const allIds = [...new Set(rows.map((r) => r.id))];
  const details: Details = {
    people: loadPeople(db, rows.map((r) => r.author_id)),
    media: loadPostMedia(db, allIds),
    reactions: summarizeReactions(db, "post", allIds, viewerId),
    viewerId,
  };

  const sharedBy = (row: PostRow): Post["shared"] => {
    if (!row.is_share && row.shared_post_id === null) return null;
    const original = row.shared_post_id === null ? undefined : originals.get(row.shared_post_id);
    return original ? toPost(original, null, details) : "unavailable";
  };
  return ids.flatMap((id) => {
    const row = posts.get(id);
    return row ? [toPost(row, sharedBy(row), details)] : [];
  });
};
