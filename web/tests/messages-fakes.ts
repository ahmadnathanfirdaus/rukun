import { mutableStateOf } from "compose-typescript";
import { createUploadManager } from "compose-typescript/files";
import type { ClientEvent, Conversation, MediaItem, Message, Notification, ServerEvent, UnreadCounts, UploadCompletion } from "rukun-contract";
import { vi, type Mock } from "vitest";
import type { MediaUploads } from "../src/di/uploads.ts";
import type { DraftStorage } from "../src/domain/messages/draft-storage.ts";
import type { MessageRepository } from "../src/domain/messages/message-repository.ts";
import { DEFAULT_ALERT_SETTINGS, type AlertSettings } from "../src/domain/notifications/alert-settings.ts";
import type { NotificationRepository } from "../src/domain/notifications/notification-repository.ts";
import type { FileTools } from "../src/presentation/messages/attachments/file-tools.ts";
import { ChatDockState } from "../src/presentation/messages/chat-dock-state.ts";
import { MessageStore } from "../src/presentation/messages/message-store.ts";
import { AlertCenter, type AlertOutput } from "../src/presentation/notifications/alerts/alert-center.ts";
import type { LiveEvents } from "../src/presentation/notifications/live-store.ts";
import { NotificationStore } from "../src/presentation/notifications/notification-store.ts";
import { UnreadCountsStore } from "../src/presentation/notifications/unread-counts-store.ts";
import { summary } from "./support.ts";

export const ME = 1;
const START = Date.now() - 60 * 60_000;

/** Ids and times grow together; sender 2 is the other person. */
export const message = (id: number, more: Partial<Message> = {}): Message => ({
  id, conversationId: 7, senderId: 2, text: `Message ${id}`, mediaUrl: null, createdAt: new Date(START + id * 1000).toISOString(), isRead: false, ...more,
});
export const conversation = (id: number, more: Partial<Conversation> = {}): Conversation => ({
  id, isGroup: false, title: `Person ${id}`, others: [summary(id)], lastMessage: message(id, { conversationId: id, senderId: id }), unreadCount: 0, isHidden: false, ...more,
});
export const notification = (id: number, more: Partial<Notification> = {}): Notification => ({
  id, kind: "post_comment", actor: summary(2), otherCount: 0, reaction: null, excerpt: null, href: `/posts/${id}`,
  createdAt: new Date().toISOString(), isRead: false, ...more,
});

/** Stands in for the WebSocket: `emit` plays the server. */
export const fakeLive = (isConnected = true) => {
  const connected = mutableStateOf(isConnected);
  const listeners = new Map<string, Set<(event: any) => void>>();
  const sent: ClientEvent[] = [];
  const live: LiveEvents = {
    get isConnected() { return connected.value; },
    on: (type, listener) => {
      listeners.set(type, (listeners.get(type) ?? new Set()).add(listener));
      return () => void listeners.get(type)!.delete(listener);
    },
    send: (event) => void sent.push(event),
  };
  return { live, connected, sent, emit: (event: ServerEvent) => listeners.get(event.type)?.forEach((listen) => listen(event)) };
};

export const pageOf = <T>(items: T[], nextCursor: string | null = null) => ({ items, nextCursor });

export type Mocked<T> = { [K in keyof T]: T[K] extends (...args: infer A) => infer R ? Mock<(...args: A) => R> : never };
/** Every method of a fake repository can be inspected and overridden in a test. */
export const mocked = <T extends object>(methods: T): Mocked<T> =>
  Object.fromEntries(Object.entries(methods).map(([name, method]) => [name, vi.isMockFunction(method) ? method : vi.fn(method)])) as Mocked<T>;

export const uploaded = (id: number, more: Partial<MediaItem> = {}): MediaItem => ({ id, kind: "image", url: `/media/uploads/${id}`, width: 4, height: 3, alt: "", ...more });

type Upload = (file: File, completion: UploadCompletion, options: { signal: AbortSignal; onProgress: (sentBytes: number) => void }) => Promise<MediaItem>;
/** A real queue of uploads in front of a server that is a function. */
export const fakeUploads = (send: Upload) => {
  const upload = vi.fn(send);
  const manager = createUploadManager<MediaItem>({ upload: (file, options) => upload(file, {}, options), records: null, retries: 0, progressIntervalMillis: 0 });
  const uploads: MediaUploads = { manager, add: (file, completion = {}) => manager.add(file, { upload: (f, options) => upload(f, completion, options) }) };
  return { upload, uploads };
};

export const memoryDrafts = (): DraftStorage & { saved: Map<number, string> } => {
  const saved = new Map<number, string>();
  return { saved, load: (id) => saved.get(id) ?? "", save: (id, text) => void saved.set(id, text) };
};

/** Alerts that only take notes. `attention` says where the person is looking. */
export const createAlerts = (settings: Partial<AlertSettings> = {}, attention = { isVisible: true, hasFocus: true }) => {
  const turn = { claim: vi.fn(async (_id: string) => true), decline: vi.fn((_id: string) => undefined) };
  const save = vi.fn();
  const alerts = new AlertCenter({ load: () => ({ ...DEFAULT_ALERT_SETTINGS, ...settings }), save }, turn, () => attention);
  const output = { show: vi.fn<AlertOutput["show"]>(async () => true), playSound: vi.fn() };
  alerts.connect(output);
  return { alerts, turn, save, output, attention };
};

export interface MessageFakes {
  upload?: Upload;
  drafts?: DraftStorage;
  tools?: Partial<FileTools>;
}
export const createMessages = (repository: Partial<MessageRepository> = {}, counts: Partial<UnreadCounts> = {}, fakes: MessageFakes = {}) => {
  const server = fakeLive();
  let nextId = 100;
  const all = mocked<MessageRepository>({
    conversations: async () => pageOf([conversation(7), conversation(5)]),
    conversation: async (id) => conversation(id),
    startGroup: async (userIds, name) => conversation(90, { title: name, isGroup: true, others: userIds.map((id) => summary(id)), lastMessage: null }),
    startWith: async (userId) => conversation(userId, { lastMessage: null }),
    messages: async () => pageOf([message(3), message(2), message(1)]),
    send: async (conversationId, m) => message(nextId++, { conversationId, senderId: ME, text: m.text }),
    markRead: async () => undefined,
    setHidden: async () => undefined,
    contacts: async () => [summary(2), summary(3)],
    ...repository,
  });
  const currentCounts = vi.fn(async () => ({ notifications: 0, messages: 0, friendRequests: 0, ...counts }));
  const unreadCounts = new UnreadCountsStore(server.live, { current: currentCounts });
  const { upload, uploads } = fakeUploads(fakes.upload ?? (async () => uploaded(9)));
  const tools = mocked<FileTools>({ readDetails: async () => ({}), preparePicture: async (file) => file, ...fakes.tools });
  const store = new MessageStore({
    live: server.live, repository: all, counts: unreadCounts, viewerId: () => ME, drafts: fakes.drafts ?? memoryDrafts(), createUploads: async () => uploads, tools,
  });
  return { ...server, ...createAlerts(), repository: all, currentCounts, counts: unreadCounts, store, dock: new ChatDockState(async (userId) => (await store.findOrStart(userId)).id), upload, uploads, tools };
};

export const createNotifications = (items: Notification[], repository: Partial<NotificationRepository> = {}, unread = 0) => {
  const server = fakeLive();
  const all = mocked<NotificationRepository>({
    latest: async () => pageOf(items), markRead: async () => undefined, markAllRead: async () => undefined, setDismissed: async () => undefined, ...repository,
  });
  const currentCounts = vi.fn(async () => ({ notifications: unread, messages: 0, friendRequests: 0 }));
  const counts = new UnreadCountsStore(server.live, { current: currentCounts });
  return { ...server, ...createAlerts(), repository: all, currentCounts, counts, store: new NotificationStore(server.live, all, counts) };
};
