import { HttpError, type HttpClient } from "compose-typescript/network";
import type { Group, GroupMember, GroupMembership, GroupSummary, Page, Post } from "rukun-contract";
import { OnlyAdminError, type GroupRepository } from "../../../domain/communities/groups/group.ts";
import { nullWhenMissing, toSaveResult } from "../requests.ts";

type MembershipReply = { membership: GroupMembership };

export const createGroupApiRepository = (http: HttpClient): GroupRepository => {
  const path = (slug: string) => `/api/groups/${encodeURIComponent(slug)}`;
  return {
    mine: (cursor, signal, limit) => http.get<Page<GroupSummary>>("/api/groups", { query: { filter: "mine", cursor, limit }, signal }),
    discover: (category, cursor, signal) =>
      http.get<Page<GroupSummary>>("/api/groups", { query: { filter: "discover", category, cursor }, signal }),
    find: (slug, signal) => nullWhenMissing(http.get<Group>(path(slug), { signal })),
    members: (slug, cursor, signal) => http.get<Page<GroupMember>>(`${path(slug)}/members`, { query: { cursor }, signal }),
    requests: (slug, signal) => http.get<GroupMember[]>(`${path(slug)}/requests`, { signal }),
    approve: async (slug, userId) => void (await http.put(`${path(slug)}/requests/${userId}`, {})),
    decline: async (slug, userId) => void (await http.delete(`${path(slug)}/requests/${userId}`)),
    posts: (slug, cursor, signal) => http.get<Page<Post>>(`${path(slug)}/posts`, { query: { cursor }, signal }),
    join: async (slug) => (await http.put<MembershipReply>(`${path(slug)}/membership`, {})).membership,
    leave: async (slug) => {
      try {
        return (await http.delete<MembershipReply>(`${path(slug)}/membership`)).membership;
      } catch (e) {
        throw e instanceof HttpError && e.status === 403 ? new OnlyAdminError() : e;
      }
    },
    create: (group) => toSaveResult(http.post<Group>("/api/groups", group)),
  };
};
