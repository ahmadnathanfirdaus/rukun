import { HttpError, type HttpClient } from "compose-typescript/network";
import type { FriendRequest, Page, PersonCard, Photo, Post, Profile, Relationship, ValidationErrors } from "rukun-contract";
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
    photosOf: (username, request) => page<Photo>(userPath(username, "/photos"), request),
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
  };
};
