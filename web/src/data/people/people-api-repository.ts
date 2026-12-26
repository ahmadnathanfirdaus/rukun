import { HttpError, type HttpClient } from "compose-typescript/network";
import type { FriendCode, FriendRequest, Page, PersonCard, Photo, PhotoMonth, Post, Profile, Relationship, ValidationErrors } from "rukun-contract";
import type { PeopleQuery, PeopleRepository } from "../../domain/people/people.ts";

const userPath = (username: string, rest = "") => `/api/users/${encodeURIComponent(username)}${rest}`;

export const createPeopleApiRepository = (http: HttpClient): PeopleRepository => {
  const page = <T>(path: string, { cursor, query, signal }: PeopleQuery) => http.get<Page<T>>(path, { query: { cursor, query }, signal });
  const relationship = async (request: Promise<{ relationship: Relationship }>) => (await request).relationship;

  return {
    profile: async (username, signal) => {
      try {
        return await http.get<Profile>(userPath(username), { signal });
      } catch (e) {
        if (e instanceof HttpError && e.status === 404) return null;
        throw e;
      }
    },
    friendsOf: (username, request) => page<PersonCard>(userPath(username, "/friends"), request),
    photosOf: (username, { cursor, month, signal }) => http.get<Page<Photo>>(userPath(username, "/photos"), { query: { cursor, month }, signal }),
    photoMonthsOf: (username, signal) => http.get<PhotoMonth[]>(userPath(username, "/photos/months"), { signal }),
    postsOf: (username, request) => page<Post>(userPath(username, "/posts"), request),
    updateProfile: async (change) => {
      try {
        return { outcome: "ok", profile: await http.patch<Profile>("/api/me/profile", change) };
      } catch (e) {
        if (e instanceof HttpError && e.status === 422) return { outcome: "invalid", errors: (e.body as ValidationErrors).fields };
        throw e;
      }
    },

    friends: (request) => page<PersonCard>("/api/friends", request),
    suggestions: (request) => page<PersonCard>("/api/friends/suggestions", request),
    requests: (request) => page<FriendRequest>("/api/friends/requests", request),
    connect: (userId) => relationship(http.put(`/api/friends/${userId}`, {})),
    disconnect: (userId) => relationship(http.delete(`/api/friends/${userId}`)),

    friendCode: async (signal) => (await http.get<FriendCode>("/api/me/friend-code", { signal })).code,
    renewFriendCode: async () => (await http.post<FriendCode>("/api/me/friend-code", {})).code,
    findByCode: async (code, signal) => {
      try {
        return { outcome: "found", person: await http.get<PersonCard>(`/api/friend-codes/${encodeURIComponent(code)}`, { signal }) };
      } catch (e) {
        if (e instanceof HttpError && e.status === 404) return { outcome: "unknown" };
        if (e instanceof HttpError && e.status === 429) return { outcome: "too_many" };
        throw e;
      }
    },
  };
};
