import { mutableStateOf, retain, type ModifierChain, type SharedTransitionScope, type State } from "compose-typescript";
import type { Reactor, UploadPurpose } from "rukun-contract";
import type { MediaUploads } from "../../../di/uploads.ts";
import type { CommentsViewModel } from "../comments/comments-view-model.ts";
import type { CommentRepository } from "../../../domain/posts/comment.ts";
import type { PostRepository } from "../../../domain/posts/post.ts";
import type { Notify } from "./notices.ts";
import type { PostEntry } from "./post-entry.ts";
import type { PostStore } from "./post-store.ts";

/** The code that sends files is only downloaded when somebody chooses one. */
export type CreateUploads = (purpose: UploadPurpose) => MediaUploads | Promise<MediaUploads>;

export interface PostServices {
  store: PostStore;
  posts: PostRepository;
  comments: CommentRepository;
  /** A new queue for each place that sends photos and videos. */
  createUploads: CreateUploads;
  notify: Notify;
}

export type PostOverlay =
  /** `origin` is the group of photos it was opened from, where the photo goes back to. */
  | { kind: "media"; entry: PostEntry; index: number; origin: string }
  | { kind: "edit" | "share" | "report"; entry: PostEntry }
  | { kind: "delete"; entry: PostEntry }
  | { kind: "reactors"; load: (signal: AbortSignal) => Promise<Reactor[]> };

/** Lets a photo grow out of its post into the viewer. Comes with the code of the viewer. */
export interface PhotoTransition {
  scope: SharedTransitionScope;
  /** Call it while composing. `visible` is false while the photo is in the viewer. */
  modifier: (options: { key: string; visible?: boolean }) => ModifierChain;
}
/** The same on both sides. The original of a share can be on the screen twice, so the group belongs to it. */
export const photoKey = (origin: string, mediaId: number): string => `${origin}:${mediaId}`;

/** What a screen with posts shares with its cards: services, the one dialog that can be open, and the open comments. */
export class PostOverlays {
  private readonly active = mutableStateOf<PostOverlay | null>(null);
  private readonly viewerWanted = mutableStateOf(false);
  /** null until the viewer has been downloaded. Photos then simply appear. */
  readonly photoTransition = mutableStateOf<PhotoTransition | null>(null);
  private readonly comments = new Map<number, CommentsViewModel>();

  constructor(readonly services: PostServices) {}

  get current(): State<PostOverlay | null> { return this.active; }

  open(overlay: PostOverlay): void {
    this.active.value = overlay;
  }
  close(): void {
    this.active.value = null;
  }

  /** Someone is about to open a photo, so the viewer has to know where the photos are. */
  get expectsViewer(): State<boolean> { return this.viewerWanted; }
  expectViewer(): void {
    this.viewerWanted.value = true;
  }

  /** Comments stay as they were, also what was being written, while their post is scrolled out of sight. */
  commentsOf(postId: number, create: () => CommentsViewModel): CommentsViewModel {
    const known = this.comments.get(postId);
    if (known) return known;
    const created = create();
    this.comments.set(postId, created);
    return created;
  }
  clear(): void {
    for (const comments of this.comments.values()) comments.clear();
    this.comments.clear();
  }
}

/** One per screen, and still the same after coming back to it. */
export const rememberPostOverlays = (services: PostServices): PostOverlays =>
  retain(services, () => new PostOverlays(services), { onRelease: (overlays) => overlays.clear() });
