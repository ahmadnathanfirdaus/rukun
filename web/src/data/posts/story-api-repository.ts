import type { HttpClient } from "compose-typescript/network";
import type { Story, StoryTray } from "rukun-contract";
import type { StoryRepository } from "../../domain/posts/story.ts";

export const createStoryApiRepository = (http: HttpClient): StoryRepository => ({
  trays: (signal) => http.get<StoryTray[]>("/api/stories", { signal }),
  create: (story) => http.post<Story>("/api/stories", story),
  markSeen: (id) => http.put(`/api/stories/${id}/seen`, {}),
  remove: (id) => http.delete(`/api/stories/${id}`),
});
