import type { HttpClient } from "compose-typescript/network";
import type { Notification, Page, UnreadCounts } from "rukun-contract";
import type { NotificationRepository, UnreadCountsRepository } from "../../domain/notifications/notification-repository.ts";

export const createNotificationApiRepository = (http: HttpClient): NotificationRepository => ({
  latest: (cursor, signal) => http.get<Page<Notification>>("/api/notifications", { query: { cursor }, signal }),
  markRead: (id) => http.put(`/api/notifications/${id}/read`, {}),
  markAllRead: () => http.put("/api/notifications/read", {}),
  setDismissed: (id, isDismissed) => (isDismissed ? http.put(`/api/notifications/${id}/dismissed`, {}) : http.delete(`/api/notifications/${id}/dismissed`)),
});
export const createUnreadCountsApiRepository = (http: HttpClient): UnreadCountsRepository => ({
  current: (signal) => http.get<UnreadCounts>("/api/counts", { signal }),
});
