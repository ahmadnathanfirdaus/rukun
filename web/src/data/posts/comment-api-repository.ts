import type { HttpClient } from "compose-typescript/network";
import type { Comment, Page, ReactionSummary, Reactor } from "rukun-contract";
import type { CommentRepository } from "../../domain/posts/comment.ts";

export const createCommentApiRepository = (http: HttpClient): CommentRepository => ({
  list: (postId, parentId, cursor, signal) =>
    http.get<Page<Comment>>(`/api/posts/${postId}/comments`, { query: { parentId, cursor }, signal }),
  add: (postId, comment) => http.post<Comment>(`/api/posts/${postId}/comments`, comment),
  remove: (id) => http.delete(`/api/comments/${id}`),
  react: (id, kind) => {
    const path = `/api/comments/${id}/reaction`;
    return kind ? http.put<ReactionSummary>(path, { kind }) : http.delete<ReactionSummary>(path);
  },
  reactors: (id, signal) => http.get<Reactor[]>(`/api/comments/${id}/reactions`, { signal }),
});
