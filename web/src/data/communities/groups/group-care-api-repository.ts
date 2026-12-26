import { HttpError, type HttpClient } from "compose-typescript/network";
import type { ChangedMembers, GroupLogEntry, ManagedMember, NumberedPage, Page, PostReport } from "rukun-contract";
import { ReportClosedError, type GroupCareRepository } from "../../../domain/communities/groups/group-care.ts";
import { toSaveResult } from "../requests.ts";

/** The most the server changes at once. */
const MOST = 100;
const inParts = async (ids: readonly number[], change: (part: readonly number[]) => Promise<ChangedMembers>): Promise<ChangedMembers> => {
  const changed: number[] = [];
  for (let at = 0; at < ids.length; at += MOST) changed.push(...(await change(ids.slice(at, at + MOST))).ids);
  return { ids: changed };
};

export const createGroupCareApiRepository = (http: HttpClient): GroupCareRepository => {
  const path = (slug: string, rest = "") => `/api/groups/${encodeURIComponent(slug)}${rest}`;
  const members = (slug: string, ids: readonly number[]) => `${path(slug, "/managed-members")}?ids=${ids.join(",")}`;
  return {
    update: async (slug, change) => {
      const saved = await toSaveResult(http.patch(path(slug), change));
      return saved.outcome === "ok" ? { outcome: "ok", value: null } : saved;
    },
    members: (slug, { search, role, sort, descending, page, pageSize }, signal) =>
      http.get<NumberedPage<ManagedMember>>(path(slug, "/managed-members"), { query: { query: search, role, sort, direction: descending ? "desc" : "asc", page, pageSize }, signal }),
    setAdmin: (slug, ids, isAdmin) => inParts(ids, (part) => http.patch<ChangedMembers>(members(slug, part), { isAdmin })),
    removeMembers: (slug, ids) => inParts(ids, (part) => http.delete<ChangedMembers>(members(slug, part))),
    reports: (slug, isOpen, cursor, signal) => http.get<Page<PostReport>>(path(slug, "/reports"), { query: { status: isOpen ? "open" : "closed", cursor }, signal }),
    openReports: async (slug, signal) => (await http.get<{ open: number }>(path(slug, "/reports/count"), { signal })).open,
    decide: async (slug, id, decision) => {
      try {
        return await http.put<PostReport>(path(slug, `/reports/${id}`), { decision });
      } catch (e) {
        throw e instanceof HttpError && e.status === 409 ? new ReportClosedError() : e;
      }
    },
    log: (slug, cursor, signal) => http.get<Page<GroupLogEntry>>(path(slug, "/log"), { query: { cursor }, signal }),
  };
};
