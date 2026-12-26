import type { Database } from "bun:sqlite";
import type { Group, GroupMember, GroupMembership, GroupSummary, Page } from "rukun-contract";
import { toPage, type Cursor } from "../../shared/http/cursor.ts";
import { Forbidden, NotFound } from "../../shared/http/errors.ts";
import { loadPeople } from "../../shared/people.ts";
import { createReader } from "../../shared/validation.ts";
import type { AppEvents } from "../../shared/app-events.ts";
import type { Counts } from "../notifications/counts.ts";
import type { GroupMemberRow, GroupRepository, GroupRow } from "./repository.ts";
import { createSlug } from "./slug.ts";

const DAY_MS = 86_400_000;
const ACTIVITY_DAYS = 30;
const MAX_FRIENDS = 8;
const MAX_REQUESTS = 100;
const COVERS = 1000;

export type GroupFilter = "mine" | "discover";

interface Dependencies {
  db: Database;
  repository: GroupRepository;
  summarize: (ids: number[], viewerId: number) => GroupSummary[];
  counts: Counts;
  events: AppEvents;
  now: () => number;
}

const isInside = (group: GroupRow): boolean => group.role === "member" || group.role === "admin";
const canRead = (group: GroupRow): boolean => !group.isPrivate || isInside(group);

export const createGroupService = ({ db, repository, summarize, counts, events, now }: Dependencies) => {
  const require = (slug: string, viewerId: number): GroupRow => {
    const group = repository.find(slug, viewerId);
    if (!group) throw new NotFound();
    return group;
  };

  /** Average over the last month, or over the life of a younger group. */
  const postsPerDay = (group: GroupRow): number => {
    const days = Math.min(ACTIVITY_DAYS, Math.max(1, (now() - group.createdAt) / DAY_MS));
    return Math.round((repository.postsSince(group.id, now() - ACTIVITY_DAYS * DAY_MS) / days) * 10) / 10;
  };

  const find = (slug: string, viewerId: number): Group => {
    const group = require(slug, viewerId);
    const friendIds = canRead(group) ? repository.friendIds(group.id, viewerId, MAX_FRIENDS) : [];
    const people = loadPeople(db, friendIds);
    return {
      ...summarize([group.id], viewerId)[0],
      description: group.description,
      createdAt: new Date(group.createdAt).toISOString(),
      postsPerDay: postsPerDay(group),
      friendsInGroup: friendIds.map((id) => people.get(id)!),
      canRead: canRead(group),
    };
  };

  /** Only admins know that requests exist. */
  const requireAdmin = (slug: string, viewerId: number): GroupRow => {
    const group = require(slug, viewerId);
    if (group.role !== "admin") throw new NotFound();
    return group;
  };
  const toMembers = (rows: GroupMemberRow[]): GroupMember[] => {
    const people = loadPeople(db, rows.map((r) => r.userId));
    return rows.map((r) => ({ person: people.get(r.userId)!, isAdmin: r.role === "admin", joinedAt: new Date(r.joinedAt).toISOString() }));
  };

  return {
    find,
    list: (viewerId: number, filter: GroupFilter, category: string | null, cursor: Cursor | null, limit: number): Page<GroupSummary> =>
      toPage(
        repository[filter](viewerId, category, cursor, limit + 1), limit,
        (r) => ({ at: r.rank, id: r.id }),
        (rows) => summarize(rows.map((r) => r.id), viewerId),
      ),
    create: (viewerId: number, body: Record<string, unknown>): Group => {
      const input = createReader(body);
      const name = input.text("name", { max: 80, min: 3 });
      const description = input.text("description", { max: 2000, optional: true });
      const category = input.text("category", { max: 40 });
      const isPrivate = body.isPrivate ?? false;
      if (typeof isPrivate !== "boolean") input.fail("isPrivate", "invalid");
      input.done();

      const slug = createSlug(name, repository.isSlugTaken);
      const coverUrl = `/media/generated/group/${Bun.hash.crc32(slug) % COVERS}.svg`;
      const id = repository.create({ slug, name, description, category, isPrivate: isPrivate === true, coverUrl, creatorId: viewerId, now: now() });
      events.emit({ type: "group.changed", kind: "created", groupId: id, actorId: viewerId });
      return find(slug, viewerId);
    },
    members: (slug: string, viewerId: number, cursor: Cursor | null, limit: number): Page<GroupMember> => {
      const group = require(slug, viewerId);
      if (!canRead(group)) throw new NotFound();
      return toPage(repository.members(group.id, cursor, limit + 1), limit, (r) => ({ at: r.rank, id: r.userId }), toMembers);
    },
    requests: (slug: string, viewerId: number): GroupMember[] =>
      toMembers(repository.requests(requireAdmin(slug, viewerId).id, MAX_REQUESTS)),
    /** Approves or declines a request to join. */
    answer: (slug: string, viewerId: number, userId: number, isApproved: boolean): void => {
      const group = requireAdmin(slug, viewerId);
      if (!repository.isRequested(group.id, userId)) throw new NotFound();
      if (isApproved) repository.setRole(group.id, userId, "member", now());
      else repository.removeMember(group.id, userId);
      events.emit({ type: "group.changed", kind: isApproved ? "request_approved" : "request_declined", groupId: group.id, actorId: viewerId, subjectId: userId });
    },

    join: (slug: string, viewerId: number): { membership: GroupMembership } => {
      const group = require(slug, viewerId);
      const wanted = group.isPrivate ? "requested" : "member";
      if (isInside(group) || group.role === wanted) return { membership: group.role! };
      repository.setRole(group.id, viewerId, wanted, now());
      return { membership: wanted };
    },
    /** Leaves the group, or withdraws the request to join. */
    leave: (slug: string, viewerId: number): { membership: GroupMembership } => {
      const group = require(slug, viewerId);
      if (group.role === "admin") {
        const others = repository.countOthers(group.id, viewerId);
        if (others.members && !others.admins) throw new Forbidden();
      }
      repository.removeMember(group.id, viewerId);
      // Notifications about posts of a private group disappear with the membership.
      if (group.isPrivate) counts.push([viewerId]);
      return { membership: "none" };
    },
  };
};
export type GroupService = ReturnType<typeof createGroupService>;
