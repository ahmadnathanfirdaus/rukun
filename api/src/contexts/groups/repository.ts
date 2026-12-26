import type { Database } from "bun:sqlite";
import type { GroupAccent, NewGroup } from "rukun-contract";
import type { Cursor } from "../../shared/http/cursor.ts";

export type GroupRole = "requested" | "member" | "admin";
export interface GroupCardRow {
  id: number;
  slug: string;
  name: string;
  coverUrl: string;
  isPrivate: number;
  category: string;
  accent: GroupAccent | null;
  memberCount: number;
  role: GroupRole | null;
}
export interface GroupRow {
  id: number;
  description: string;
  createdAt: number;
  isPrivate: number;
  role: GroupRole | null;
}
export interface GroupMemberRow {
  userId: number;
  role: GroupRole;
  joinedAt: number;
}
/** An entry of a list: the group and its place in the order. */
export interface GroupPosition {
  id: number;
  rank: number;
}

/** Longer ago than any time, so one number holds both parts of the order of members. */
const ADMINS_FIRST = 1_000_000_000_000_000;
const MEMBER_COUNT = "(SELECT count(*) FROM group_members x WHERE x.group_id = g.id AND x.role <> 'requested')";

export const createGroupRepository = (db: Database) => ({
  cards: (ids: number[], viewer: number): GroupCardRow[] =>
    db.query<GroupCardRow, { ids: string; viewer: number }>(`
      SELECT g.id, g.slug, g.name, g.cover_url AS coverUrl, g.is_private AS isPrivate, g.category, g.accent, ${MEMBER_COUNT} AS memberCount, m.role
      FROM groups g LEFT JOIN group_members m ON m.group_id = g.id AND m.user_id = $viewer
      WHERE g.id IN (SELECT value FROM json_each($ids))
    `).all({ ids: JSON.stringify(ids), viewer }),
  find: (slug: string, viewer: number): GroupRow | null =>
    db.query<GroupRow, { slug: string; viewer: number }>(`
      SELECT g.id, g.description, g.created_at AS createdAt, g.is_private AS isPrivate, m.role
      FROM groups g LEFT JOIN group_members m ON m.group_id = g.id AND m.user_id = $viewer WHERE g.slug = $slug
    `).get({ slug, viewer }),

  /** Groups the viewer belongs to, most recently joined first. */
  mine: (viewer: number, category: string | null, cursor: Cursor | null, limit: number): GroupPosition[] =>
    db.query<GroupPosition, Record<string, string | number | null>>(`
      SELECT g.id, m.joined_at AS rank FROM group_members m JOIN groups g ON g.id = m.group_id
      WHERE m.user_id = $viewer AND m.role <> 'requested' AND ($category IS NULL OR g.category = $category)
        AND (m.joined_at, g.id) < ($at, $id)
      ORDER BY rank DESC, g.id DESC LIMIT $limit
    `).all({ viewer, category, limit, at: cursor?.at ?? Number.MAX_SAFE_INTEGER, id: cursor?.id ?? 0 }),
  /** Groups the viewer does not belong to yet, largest first. */
  discover: (viewer: number, category: string | null, cursor: Cursor | null, limit: number): GroupPosition[] =>
    db.query<GroupPosition, Record<string, string | number | null>>(`
      SELECT id, rank FROM (
        SELECT g.id, ${MEMBER_COUNT} AS rank FROM groups g
        WHERE ($category IS NULL OR g.category = $category)
          AND NOT EXISTS (SELECT 1 FROM group_members m WHERE m.group_id = g.id AND m.user_id = $viewer AND m.role <> 'requested')
      ) WHERE (rank, id) < ($at, $id) ORDER BY rank DESC, id DESC LIMIT $limit
    `).all({ viewer, category, limit, at: cursor?.at ?? Number.MAX_SAFE_INTEGER, id: cursor?.id ?? 0 }),

  isSlugTaken: (slug: string): boolean => db.query("SELECT 1 FROM groups WHERE slug = ?").get(slug) !== null,
  /** Stores the group with its creator as the first admin. */
  create: db.transaction((group: NewGroup & { slug: string; coverUrl: string; creatorId: number; now: number }): number => {
    const { id } = db.query<{ id: number }, Record<string, string | number>>(`
      INSERT INTO groups (slug, name, description, cover_url, is_private, category, created_at)
      VALUES ($slug, $name, $description, $coverUrl, $isPrivate, $category, $now) RETURNING id
    `).get({
      slug: group.slug, name: group.name, description: group.description, coverUrl: group.coverUrl,
      isPrivate: Number(group.isPrivate), category: group.category, now: group.now,
    })!;
    db.query("INSERT INTO group_members (group_id, user_id, role, joined_at) VALUES (?, ?, 'admin', ?)").run(id, group.creatorId, group.now);
    return id;
  }),

  postsSince: (groupId: number, since: number): number =>
    db.query<{ count: number }, [number, number]>("SELECT count(*) AS count FROM posts WHERE group_id = ? AND created_at >= ?")
      .get(groupId, since)!.count,
  friendIds: (groupId: number, viewer: number, limit: number): number[] =>
    db.query<{ id: number }, [number, number, number]>(`
      SELECT m.user_id AS id FROM friends f JOIN group_members m ON m.user_id = f.friend_id
      WHERE f.user_id = ? AND m.group_id = ? AND m.role <> 'requested' ORDER BY m.joined_at, m.user_id LIMIT ?
    `).all(viewer, groupId, limit).map((r) => r.id),
  /** Admins first, then whoever joined earliest. */
  members: (groupId: number, cursor: Cursor | null, limit: number): (GroupMemberRow & { rank: number })[] =>
    db.query<GroupMemberRow & { rank: number }, Record<string, number>>(`
      SELECT * FROM (
        SELECT user_id AS userId, role, joined_at AS joinedAt, joined_at - (role = 'admin') * ${ADMINS_FIRST} AS rank FROM group_members
        WHERE group_id = $groupId AND role <> 'requested'
      ) WHERE (rank, userId) > ($at, $id) ORDER BY rank, userId LIMIT $limit
    `).all({ groupId, limit, at: cursor?.at ?? Number.MIN_SAFE_INTEGER, id: cursor?.id ?? 0 }),

  /** People waiting for an answer, longest waiting first. */
  requests: (groupId: number, limit: number): GroupMemberRow[] =>
    db.query<GroupMemberRow, [number, number]>(`
      SELECT user_id AS userId, role, joined_at AS joinedAt FROM group_members
      WHERE group_id = ? AND role = 'requested' ORDER BY joined_at, user_id LIMIT ?
    `).all(groupId, limit),
  isRequested: (groupId: number, userId: number): boolean =>
    db.query("SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ? AND role = 'requested'").get(groupId, userId) !== null,

  setRole: (groupId: number, userId: number, role: GroupRole, now: number): void => {
    db.query(`
      INSERT INTO group_members (group_id, user_id, role, joined_at) VALUES (?, ?, ?, ?)
      ON CONFLICT DO UPDATE SET role = excluded.role, joined_at = excluded.joined_at
    `).run(groupId, userId, role, now);
  },
  removeMember: (groupId: number, userId: number): void => {
    db.query("DELETE FROM group_members WHERE group_id = ? AND user_id = ?").run(groupId, userId);
  },
  /** How many people besides this one belong to the group, and how many of them are admins. */
  countOthers: (groupId: number, userId: number): { members: number; admins: number } =>
    db.query<{ members: number; admins: number }, [number, number]>(`
      SELECT count(*) AS members, count(*) FILTER (WHERE role = 'admin') AS admins
      FROM group_members WHERE group_id = ? AND user_id <> ? AND role <> 'requested'
    `).get(groupId, userId)!,
});
export type GroupRepository = ReturnType<typeof createGroupRepository>;
