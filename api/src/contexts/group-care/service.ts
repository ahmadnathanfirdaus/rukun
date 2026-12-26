import type { Database } from "bun:sqlite";
import type {
  ChangedMembers, GroupAccent, GroupLogEntry, GroupUpdate, ManagedMember, NumberedPage, Page, PostReport, ReportReason,
} from "rukun-contract";
import type { AppEvents } from "../../shared/app-events.ts";
import { toPage, type Cursor } from "../../shared/http/cursor.ts";
import { Conflict, Forbidden, NotFound, ValidationFailed } from "../../shared/http/errors.ts";
import { loadPeople } from "../../shared/people.ts";
import { createReader } from "../../shared/validation.ts";
import type { Counts } from "../notifications/counts.ts";
import type { GroupCareRepository, LogRow, MemberQuery, ReportRow } from "./repository.ts";

const REASONS: readonly ReportReason[] = ["spam", "unkind", "false_info", "off_topic", "other"];
const ACCENTS: readonly GroupAccent[] = ["blue", "teal", "green", "orange", "red", "purple"];
const EXCERPT_LENGTH = 200;

interface Dependencies {
  db: Database;
  repository: GroupCareRepository;
  counts: Counts;
  events: AppEvents;
  now: () => number;
}

const toIso = (time: number | null): string | null => (time === null ? null : new Date(time).toISOString());

/** What the people who look after a group can do. Nobody else learns that any of this exists. */
export const createGroupCareService = ({ db, repository, counts, events, now }: Dependencies) => {
  const requireAdmin = (slug: string, viewerId: number): number => {
    const groupId = repository.groupOfAdmin(slug, viewerId);
    if (groupId === null) throw new NotFound();
    return groupId;
  };
  const toReports = (rows: ReportRow[]): PostReport[] => {
    const people = loadPeople(db, rows.flatMap((r) => [r.authorId, r.reporterId, ...(r.handledBy === null ? [] : [r.handledBy])]));
    return rows.map(({ authorId, reporterId, ...row }) => ({
      ...row,
      author: people.get(authorId)!, reporter: people.get(reporterId)!,
      handledBy: row.handledBy === null ? null : people.get(row.handledBy)!,
      createdAt: toIso(row.createdAt)!, handledAt: toIso(row.handledAt),
    }));
  };
  const toLog = (rows: LogRow[]): GroupLogEntry[] => {
    const people = loadPeople(db, rows.flatMap((r) => [r.actorId, ...(r.subjectId === null ? [] : [r.subjectId])]));
    return rows.map((r) => ({
      id: r.id, kind: r.kind, actor: people.get(r.actorId)!, subject: r.subjectId === null ? null : people.get(r.subjectId)!, createdAt: toIso(r.createdAt)!,
    }));
  };
  const byTime = (row: { createdAt: number; id: number }): Cursor => ({ at: row.createdAt, id: row.id });

  return {
    update: (slug: string, viewerId: number, body: Record<string, unknown>): void => {
      const groupId = requireAdmin(slug, viewerId);
      const input = createReader(body);
      const update: GroupUpdate = {};
      if (input.has("name")) update.name = input.text("name", { max: 80, min: 3 });
      if (input.has("description")) update.description = input.text("description", { max: 2000, optional: true });
      if (input.has("accent")) update.accent = input.optionalOneOf("accent", ACCENTS);
      input.done();
      repository.update(groupId, update);
      events.emit({ type: "group.changed", kind: "details_changed", groupId, actorId: viewerId });
    },

    members: (slug: string, viewerId: number, query: Omit<MemberQuery, "groupId">): NumberedPage<ManagedMember> => {
      const { rows, total } = repository.members({ ...query, groupId: requireAdmin(slug, viewerId) });
      const people = loadPeople(db, rows.map((r) => r.userId));
      return {
        items: rows.map((r) => ({
          person: people.get(r.userId)!, isAdmin: r.role === "admin", joinedAt: toIso(r.joinedAt)!,
          postCount: r.postCount, lastPostAt: toIso(r.lastPostAt), reportCount: r.reportCount,
        })),
        page: query.page, pageSize: query.pageSize, totalItems: total,
      };
    },
    /** The viewer keeps their own role, so a group never loses its last admin here. */
    setAdmin: (slug: string, viewerId: number, userIds: number[], body: Record<string, unknown>): ChangedMembers => {
      const groupId = requireAdmin(slug, viewerId);
      if (typeof body.isAdmin !== "boolean") throw new ValidationFailed({ isAdmin: body.isAdmin == null ? "required" : "invalid" });
      const role = body.isAdmin ? "admin" : "member";
      const ids = repository.rolesOf(groupId, userIds).filter((m) => m.userId !== viewerId && m.role !== role).map((m) => m.userId);
      repository.setRole(groupId, ids, role);
      for (const subjectId of ids) events.emit({ type: "group.changed", kind: body.isAdmin ? "admin_added" : "admin_removed", groupId, actorId: viewerId, subjectId });
      return { ids };
    },
    removeMembers: (slug: string, viewerId: number, userIds: number[]): ChangedMembers => {
      const groupId = requireAdmin(slug, viewerId);
      const ids = repository.rolesOf(groupId, userIds).filter((m) => m.userId !== viewerId).map((m) => m.userId);
      repository.removeMembers(groupId, ids);
      for (const subjectId of ids) events.emit({ type: "group.changed", kind: "member_removed", groupId, actorId: viewerId, subjectId });
      // Notifications about posts of a private group disappear with the membership.
      counts.push(ids);
      return { ids };
    },

    /** Reporting twice changes nothing. */
    report: (postId: number, viewerId: number, body: Record<string, unknown>): void => {
      const post = repository.post(postId, viewerId);
      if (!post || post.groupId === null) throw new NotFound();
      if (post.authorId === viewerId) throw new Forbidden();
      const input = createReader(body);
      const reason = input.oneOf("reason", REASONS);
      const note = input.text("note", { max: 500, optional: true });
      input.done();
      if (repository.hasOpenReport(postId, viewerId)) return;
      const excerpt = [...post.text.replace(/\s+/g, " ")].slice(0, EXCERPT_LENGTH).join("");
      repository.addReport({ groupId: post.groupId, postId, authorId: post.authorId, reporterId: viewerId, excerpt, reason, note, now: now() });
    },
    reports: (slug: string, viewerId: number, isOpen: boolean, cursor: Cursor | null, limit: number): Page<PostReport> =>
      toPage(repository.reports(requireAdmin(slug, viewerId), isOpen, cursor, limit + 1), limit, byTime, toReports),
    countOpen: (slug: string, viewerId: number): { open: number } => ({ open: repository.countOpen(requireAdmin(slug, viewerId)) }),
    /** Answers every report about the same post. */
    decide: (slug: string, viewerId: number, id: number, body: Record<string, unknown>): PostReport => {
      const groupId = requireAdmin(slug, viewerId);
      const report = repository.report(groupId, id);
      if (!report) throw new NotFound();
      const input = createReader(body);
      const decision = input.oneOf("decision", ["kept", "removed"] as const);
      input.done();
      // Another admin was faster.
      if (report.status !== "open" || report.postId === null) throw new Conflict({ error: "report_closed", report: toReports([report])[0] });
      if (decision === "removed") events.emit({ type: "post.rejected", actorId: viewerId, postId: report.postId });
      else {
        repository.closeReports(report.postId, "kept", viewerId, now());
        events.emit({ type: "group.changed", kind: "post_kept", groupId, actorId: viewerId, subjectId: report.authorId });
      }
      return toReports([repository.report(groupId, id)!])[0];
    },
    log: (slug: string, viewerId: number, cursor: Cursor | null, limit: number): Page<GroupLogEntry> =>
      toPage(repository.log(requireAdmin(slug, viewerId), cursor, limit + 1), limit, byTime, toLog),
  };
};
export type GroupCareService = ReturnType<typeof createGroupCareService>;
