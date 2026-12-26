import type { Database } from "bun:sqlite";
import type { GroupLogKind, GroupUpdate, ManagedMemberSort, ReportReason, ReportStatus } from "rukun-contract";
import type { Cursor } from "../../shared/http/cursor.ts";
import { VISIBLE_POST } from "../../shared/visibility.ts";
import { containsPattern } from "../search/like.ts";

export interface MemberQuery {
  groupId: number;
  search: string;
  role: "all" | "admin" | "member";
  sort: ManagedMemberSort;
  direction: "asc" | "desc";
  page: number;
  pageSize: number;
}
export interface ManagedMemberRow {
  userId: number;
  role: "member" | "admin";
  joinedAt: number;
  postCount: number;
  lastPostAt: number | null;
  reportCount: number;
}
export interface ReportRow {
  id: number;
  postId: number | null;
  excerpt: string;
  authorId: number;
  reporterId: number;
  reason: ReportReason;
  note: string;
  status: ReportStatus;
  createdAt: number;
  handledBy: number | null;
  handledAt: number | null;
}
export interface LogRow {
  id: number;
  kind: GroupLogKind;
  actorId: number;
  subjectId: number | null;
  createdAt: number;
}
export interface ReportedPost {
  groupId: number | null;
  authorId: number;
  text: string;
}

const SORT_COLUMNS: Record<ManagedMemberSort, string> = { name: "u.name COLLATE NOCASE", joined: "m.joined_at", posts: "postCount", reports: "reportCount" };
const MEMBERS = `
  FROM group_members m JOIN users u ON u.id = m.user_id
  WHERE m.group_id = $groupId AND m.role <> 'requested' AND ($role = 'all' OR m.role = $role)
    AND (u.name LIKE $pattern ESCAPE '\\' OR u.username LIKE $pattern ESCAPE '\\')`;
const REPORT = `
  SELECT id, post_id AS postId, excerpt, author_id AS authorId, reporter_id AS reporterId, reason, note, status, created_at AS createdAt,
    handled_by AS handledBy, handled_at AS handledAt
  FROM post_reports`;
const fromLatest = (cursor: Cursor | null) => ({ at: cursor?.at ?? Number.MAX_SAFE_INTEGER, id: cursor?.id ?? 0 });

export const createGroupCareRepository = (db: Database) => ({
  /** null unless this person looks after the group. */
  groupOfAdmin: (slug: string, userId: number): number | null =>
    db.query<{ id: number }, [string, number]>(`
      SELECT g.id FROM groups g JOIN group_members m ON m.group_id = g.id WHERE g.slug = ? AND m.user_id = ? AND m.role = 'admin'
    `).get(slug, userId)?.id ?? null,
  update: (groupId: number, { name, description, accent }: GroupUpdate): void => {
    db.query(`
      UPDATE groups SET name = coalesce($name, name), description = coalesce($description, description),
        accent = CASE WHEN $hasAccent THEN $accent ELSE accent END
      WHERE id = $groupId
    `).run({ groupId, name: name ?? null, description: description ?? null, hasAccent: Number(accent !== undefined), accent: accent ?? null });
  },

  /** People who compare equal are ordered by id, so that nobody shows up on two pages. */
  members: ({ groupId, search, role, sort, direction, page, pageSize }: MemberQuery): { rows: ManagedMemberRow[]; total: number } => {
    const filter = { groupId, role, pattern: containsPattern(search) };
    const order = direction === "asc" ? "ASC" : "DESC";
    return {
      total: db.query<{ total: number }, Record<string, string | number>>(`SELECT count(*) AS total ${MEMBERS}`).get(filter)!.total,
      rows: db.query<ManagedMemberRow, Record<string, string | number>>(`
        SELECT m.user_id AS userId, m.role, m.joined_at AS joinedAt,
          (SELECT count(*) FROM posts p WHERE p.group_id = m.group_id AND p.author_id = m.user_id) AS postCount,
          (SELECT max(p.created_at) FROM posts p WHERE p.group_id = m.group_id AND p.author_id = m.user_id) AS lastPostAt,
          (SELECT count(*) FROM post_reports r WHERE r.group_id = m.group_id AND r.author_id = m.user_id) AS reportCount
        ${MEMBERS} ORDER BY ${SORT_COLUMNS[sort]} ${order}, m.user_id ${order} LIMIT $limit OFFSET $offset
      `).all({ ...filter, limit: pageSize, offset: (page - 1) * pageSize }),
    };
  },
  /** Which of these are in the group, with what they are in it. */
  rolesOf: (groupId: number, userIds: number[]): { userId: number; role: "member" | "admin" }[] =>
    db.query<{ userId: number; role: "member" | "admin" }, [number, string]>(`
      SELECT user_id AS userId, role FROM group_members
      WHERE group_id = ? AND role <> 'requested' AND user_id IN (SELECT value FROM json_each(?)) ORDER BY user_id
    `).all(groupId, JSON.stringify(userIds)),
  setRole: (groupId: number, userIds: number[], role: "member" | "admin"): void => {
    db.query("UPDATE group_members SET role = ? WHERE group_id = ? AND user_id IN (SELECT value FROM json_each(?))").run(role, groupId, JSON.stringify(userIds));
  },
  removeMembers: (groupId: number, userIds: number[]): void => {
    db.query("DELETE FROM group_members WHERE group_id = ? AND user_id IN (SELECT value FROM json_each(?))").run(groupId, JSON.stringify(userIds));
  },

  /** null when the viewer cannot see it. */
  post: (postId: number, viewer: number): ReportedPost | null =>
    db.query<ReportedPost, Record<string, number>>(`
      SELECT p.group_id AS groupId, p.author_id AS authorId, p.text FROM posts p WHERE p.id = $postId AND ${VISIBLE_POST}
    `).get({ postId, viewer }),
  hasOpenReport: (postId: number, reporterId: number): boolean =>
    db.query("SELECT 1 FROM post_reports WHERE post_id = ? AND reporter_id = ? AND status = 'open'").get(postId, reporterId) !== null,
  addReport: (r: { groupId: number; postId: number; authorId: number; reporterId: number; excerpt: string; reason: ReportReason; note: string; now: number }): void => {
    db.query(`
      INSERT INTO post_reports (group_id, post_id, author_id, reporter_id, excerpt, reason, note, created_at)
      VALUES ($groupId, $postId, $authorId, $reporterId, $excerpt, $reason, $note, $now)
    `).run({ ...r });
  },
  reports: (groupId: number, isOpen: boolean, cursor: Cursor | null, limit: number): ReportRow[] =>
    db.query<ReportRow, Record<string, number>>(`
      ${REPORT} WHERE group_id = $groupId AND (status = 'open') = $isOpen AND (created_at, id) < ($at, $id)
      ORDER BY created_at DESC, id DESC LIMIT $limit
    `).all({ groupId, isOpen: Number(isOpen), limit, ...fromLatest(cursor) }),
  report: (groupId: number, id: number): ReportRow | null =>
    db.query<ReportRow, [number, number]>(`${REPORT} WHERE group_id = ? AND id = ?`).get(groupId, id),
  countOpen: (groupId: number): number =>
    db.query<{ count: number }, [number]>("SELECT count(*) AS count FROM post_reports WHERE group_id = ? AND status = 'open'").get(groupId)!.count,
  /** Several people can report the same post. One decision answers all of them. */
  closeReports: (postId: number, status: "kept" | "removed", handledBy: number | null, now: number): void => {
    db.query("UPDATE post_reports SET status = ?, handled_by = ?, handled_at = ? WHERE post_id = ? AND status = 'open'").run(status, handledBy, now, postId);
  },

  addLog: (groupId: number, kind: GroupLogKind, actorId: number, subjectId: number | null, now: number): void => {
    db.query("INSERT INTO group_log (group_id, kind, actor_id, subject_id, created_at) VALUES (?, ?, ?, ?, ?)").run(groupId, kind, actorId, subjectId, now);
  },
  log: (groupId: number, cursor: Cursor | null, limit: number): LogRow[] =>
    db.query<LogRow, Record<string, number>>(`
      SELECT id, kind, actor_id AS actorId, subject_id AS subjectId, created_at AS createdAt FROM group_log
      WHERE group_id = $groupId AND (created_at, id) < ($at, $id) ORDER BY created_at DESC, id DESC LIMIT $limit
    `).all({ groupId, limit, ...fromLatest(cursor) }),
});
export type GroupCareRepository = ReturnType<typeof createGroupCareRepository>;
