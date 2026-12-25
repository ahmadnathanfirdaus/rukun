import type { Group, GroupMember, GroupMembership, GroupSummary, NewGroup, Page, Post } from "rukun-contract";
import { MIN_NAME, checkText, type FieldErrors, type SaveResult } from "../save-result.ts";

export const GROUP_CATEGORIES = ["hobbies", "local", "learning", "technology", "sports", "food", "parenting", "business", "travel", "arts"] as const;
export type GroupCategory = (typeof GROUP_CATEGORIES)[number];
export const GROUP_LIMITS = { name: 80, description: 2000 };

export class OnlyAdminError extends Error {}

export interface GroupRepository {
  mine(cursor: string | null, signal?: AbortSignal, limit?: number): Promise<Page<GroupSummary>>;
  discover(category: string | null, cursor: string | null, signal?: AbortSignal): Promise<Page<GroupSummary>>;
  /** null when the group does not exist. */
  find(slug: string, signal?: AbortSignal): Promise<Group | null>;
  /** Admins first, then whoever joined earliest. */
  members(slug: string, cursor: string | null, signal?: AbortSignal): Promise<Page<GroupMember>>;
  /** People waiting for approval, the longest waiting first. Only for admins. */
  requests(slug: string, signal?: AbortSignal): Promise<GroupMember[]>;
  approve(slug: string, userId: number): Promise<void>;
  decline(slug: string, userId: number): Promise<void>;
  posts(slug: string, cursor: string | null, signal?: AbortSignal): Promise<Page<Post>>;
  join(slug: string): Promise<GroupMembership>;
  /** Throws OnlyAdminError when the group would be left without an admin. */
  leave(slug: string): Promise<GroupMembership>;
  create(group: NewGroup): Promise<SaveResult<Group>>;
}

export const isMember = (membership: GroupMembership): boolean => membership === "member" || membership === "admin";

/** Only private groups have requests, and only admins answer them. */
export const canAnswerRequests = (group: GroupSummary): boolean => group.isPrivate && group.membership === "admin";

/** What joining leads to: private groups ask an admin first. */
export const membershipAfterJoining = (group: GroupSummary): GroupMembership => (group.isPrivate ? "requested" : "member");

/** The group as the viewer sees it with another membership, including the count and the right to read. */
export const withMembership = <G extends GroupSummary>(group: G, membership: GroupMembership): G => {
  const change = Number(isMember(membership)) - Number(isMember(group.membership));
  return {
    ...group,
    membership,
    memberCount: group.memberCount + change,
    ...("canRead" in group && { canRead: !group.isPrivate || isMember(membership) }),
  };
};

export const validateNewGroup = (group: NewGroup): FieldErrors => ({
  ...checkText({ name: group.name, category: group.category }, { name: GROUP_LIMITS.name, category: 40 }, { name: MIN_NAME }),
  ...(group.description.trim().length > GROUP_LIMITS.description && { description: "too_long" as const }),
});
