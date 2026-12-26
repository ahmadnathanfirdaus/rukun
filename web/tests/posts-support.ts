import { CompositionLocalProvider, flushSync, type Content } from "compose-typescript";
import { LocalLoadingLabels } from "compose-typescript/ui";
import { createUploadManager } from "compose-typescript/files";
import type { Comment, MediaItem, Page, Story, StoryTray, UploadCompletion } from "rukun-contract";
import { vi } from "vitest";
import * as parts from "../src/presentation/posts/parts.ts";
import type { PrepareMedia } from "../src/presentation/posts/media/prepare-media.ts";
import { PostStore } from "../src/presentation/posts/store/post-store.ts";
import type { PostServices } from "../src/presentation/posts/store/post-overlays.ts";
import { renderSignedIn, summary } from "./support.ts";

/** With the words for loading and failed parts, which the shell gives to the whole app. */
export const renderPosts = (content: Content) => renderSignedIn(() =>
  CompositionLocalProvider([LocalLoadingLabels.provides({ loading: "Loading", failed: "Failed", retry: "Retry" })], content));

/** Everything that is downloaded later, so a test can click without waiting. Give it to beforeAll(). */
export const loadParts = async (): Promise<void> => {
  await Promise.all(Object.values(parts).map((part) => part.preload()));
};

export const photo = (id: number, more: Partial<MediaItem> = {}): MediaItem =>
  ({ id, kind: "image", url: `/m/${id}.svg`, width: 1200, height: 900, alt: "", ...more });
export const comment = (id: number, more: Partial<Comment> = {}): Comment => ({
  id, postId: 1, parentId: null, author: summary(3), text: `Comment ${id}`, createdAt: new Date().toISOString(),
  reactions: { total: 0, top: [], mine: null }, replyCount: 0, canDelete: false, ...more,
});
export const story = (id: number, more: Partial<Story> = {}): Story =>
  ({ id, mediaUrl: null, text: `Story ${id}`, background: "ocean", createdAt: new Date().toISOString(), isSeen: false, ...more });
export const tray = (authorId: number, stories: Story[]): StoryTray => ({ author: summary(authorId), stories, allSeen: stories.every((s) => s.isSeen) });
export const page = <T>(items: T[], nextCursor: string | null = null): Page<T> => ({ items, nextCursor });

export type FakeUpload = (file: File, completion?: UploadCompletion) => Promise<MediaItem>;
/** A real queue, in which `upload` stands for the server. */
export const fakeUploads = (upload: FakeUpload) => () => {
  const manager = createUploadManager<MediaItem>({ upload: (f) => upload(f), records: null, retries: 0 });
  return { manager, add: (file: File, completion?: UploadCompletion) => manager.add(file, { upload: (f) => upload(f, completion) }) };
};

export const file = (name: string, bytes = 1): File =>
  new File([new Uint8Array(bytes)], name, { type: name.endsWith(".mp4") ? "video/mp4" : "image/png" });
/** Test browsers cannot open pictures or videos. */
export const fakePrepare = (more: Partial<PrepareMedia> = {}): PrepareMedia => ({
  photo: async (photo) => photo,
  video: async () => ({ poster: file("poster.png"), durationMs: 9000, width: 640, height: 360 }),
  ...more,
});

/** Repositories that answer nothing useful until a test says otherwise. */
export const fakeServices = (more: { posts?: object; comments?: object; upload?: FakeUpload } = {}) => {
  const notify = vi.fn();
  const posts = { react: vi.fn(), ...more.posts } as unknown as PostServices["posts"];
  const comments = { list: async () => page([]), ...more.comments } as unknown as PostServices["comments"];
  const createUploads = vi.fn(fakeUploads(more.upload ?? (async () => photo(1))));
  return { store: new PostStore(posts, notify), posts, comments, createUploads, notify } satisfies PostServices;
};

export const defer = <T>() => {
  let resolve!: (value: T) => void, reject!: (error: unknown) => void;
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
};

export const byName = (root: ParentNode, name: string): HTMLElement => {
  const found = [...root.querySelectorAll<HTMLElement>("button, a, input, textarea, [role=menuitem]")]
    .find((e) => (e.getAttribute("aria-label") ?? e.textContent) === name);
  if (!found) throw new Error(`No control named "${name}".`);
  return found;
};
export const click = (root: ParentNode, name: string): void => {
  byName(root, name).click();
  flushSync();
};
export const press = (target: Element, key: string, more: KeyboardEventInit = {}): void => {
  target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...more }));
  flushSync();
};
export const type = (field: HTMLElement, text: string): void => {
  (field as HTMLTextAreaElement).value = text;
  field.dispatchEvent(new Event("input", { bubbles: true }));
  flushSync();
};
