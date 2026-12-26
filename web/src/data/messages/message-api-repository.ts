import { HttpError, type HttpClient } from "compose-typescript/network";
import type { Conversation, Message, Page, UserSummary } from "rukun-contract";
import type { MessageRepository } from "../../domain/messages/message-repository.ts";

export const createMessageApiRepository = (http: HttpClient): MessageRepository => ({
  conversations: (cursor, signal) => http.get<Page<Conversation>>("/api/conversations", { query: { cursor }, signal }),
  conversation: async (id, signal) => {
    try {
      return await http.get<Conversation>(`/api/conversations/${id}`, { signal });
    } catch (e) {
      if (e instanceof HttpError && e.status === 404) return null;
      throw e;
    }
  },
  startWith: (userId) => http.post<Conversation>("/api/conversations", { userId }),
  startGroup: (userIds, name) => http.post<Conversation>("/api/conversations", { userIds, ...(name && { name }) }),
  messages: (id, cursor, signal) => http.get<Page<Message>>(`/api/conversations/${id}/messages`, { query: { cursor }, signal }),
  send: (id, message) => http.post<Message>(`/api/conversations/${id}/messages`, message),
  markRead: (id) => http.put(`/api/conversations/${id}/read`, {}),
  setHidden: (id, isHidden) => (isHidden ? http.put(`/api/conversations/${id}/hidden`, {}) : http.delete(`/api/conversations/${id}/hidden`)),
  contacts: (signal) => http.get<UserSummary[]>("/api/friends/online", { signal }),
});
