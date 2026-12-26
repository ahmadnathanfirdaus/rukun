import { HttpError, type HttpClient } from "compose-typescript/network";
import type { Page, Post, ReactionSummary, Reactor } from "rukun-contract";
import type { PostRepository } from "../../domain/posts/post.ts";

export const createPostApiRepository = (http: HttpClient): PostRepository => ({
  feed: (cursor, signal) => http.get<Page<Post>>("/api/feed", { query: { cursor }, signal }),
  saved: (cursor, signal) => http.get<Page<Post>>("/api/saved", { query: { cursor }, signal }),
  find: async (id, signal) => {
    try {
      return await http.get<Post>(`/api/posts/${id}`, { signal });
    } catch (e) {
      if (e instanceof HttpError && e.status === 404) return null;
      throw e;
    }
  },
  create: (post) => http.post<Post>("/api/posts", post),
  update: (id, change) => http.patch<Post>(`/api/posts/${id}`, change),
  remove: (id) => http.delete(`/api/posts/${id}`),
  setSaved: async (id, isSaved) => {
    const path = `/api/posts/${id}/saved`;
    const result = await (isSaved ? http.put<{ isSaved: boolean }>(path, {}) : http.delete<{ isSaved: boolean }>(path));
    return result.isSaved;
  },
  react: (id, kind) => {
    const path = `/api/posts/${id}/reaction`;
    return kind ? http.put<ReactionSummary>(path, { kind }) : http.delete<ReactionSummary>(path);
  },
  report: async (id, report) => void (await http.post(`/api/posts/${id}/reports`, report)),
  reactors: (id, signal) => http.get<Reactor[]>(`/api/posts/${id}/reactions`, { signal }),
});
