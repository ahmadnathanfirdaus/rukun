import type { ChangedMembers, Group, GroupAccent, GroupLogEntry, GroupUpdate, ManagedMember, ManagedMemberSort, NumberedPage, Page, PostReport } from "rukun-contract";
import type { SaveResult } from "../save-result.ts";

export const GROUP_ACCENTS = ["blue", "teal", "green", "orange", "red", "purple"] as const satisfies readonly GroupAccent[];

export const MEMBER_SORTS = ["name", "joined", "posts", "reports"] as const satisfies readonly ManagedMemberSort[];
export interface MembersQuery {
  search: string;
  role: "all" | "admin" | "member";
  sort: ManagedMemberSort;
  descending: boolean;
  page: number;
  pageSize: number;
}
/** Somebody else decided first. */
export class ReportClosedError extends Error {}

/** What the people who look after a group can do. */
export interface GroupCareRepository {
  update(slug: string, change: GroupUpdate): Promise<SaveResult<null>>;
  members(slug: string, query: MembersQuery, signal?: AbortSignal): Promise<NumberedPage<ManagedMember>>;
  setAdmin(slug: string, userIds: readonly number[], isAdmin: boolean): Promise<ChangedMembers>;
  removeMembers(slug: string, userIds: readonly number[]): Promise<ChangedMembers>;
  reports(slug: string, isOpen: boolean, cursor: string | null, signal?: AbortSignal): Promise<Page<PostReport>>;
  openReports(slug: string, signal?: AbortSignal): Promise<number>;
  /** Throws ReportClosedError when another admin was faster. */
  decide(slug: string, reportId: number, decision: "kept" | "removed"): Promise<PostReport>;
  log(slug: string, cursor: string | null, signal?: AbortSignal): Promise<Page<GroupLogEntry>>;
}

/** How somebody likes to look at the table of members. `view` belongs to the table. */
export interface SavedView {
  id: string;
  name: string;
  view: unknown;
}
export interface SavedViewStorage {
  read(): SavedView[];
  write(views: readonly SavedView[]): void;
}
export const VIEW_NAME_LIMIT = 40;

/** Only what differs, so two admins do not undo each other's changes. */
export const groupChanges = (group: Pick<Group, "name" | "description" | "accent">, next: Pick<Group, "name" | "description" | "accent">): GroupUpdate => ({
  ...(next.name.trim() !== group.name && { name: next.name.trim() }),
  ...(next.description.trim() !== group.description && { description: next.description.trim() }),
  ...(next.accent !== group.accent && { accent: next.accent }),
});
