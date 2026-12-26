import type { Page, Post } from "rukun-contract";
import { toPage, type Cursor } from "../../shared/http/cursor.ts";
import { Forbidden, NotFound, ValidationFailed } from "../../shared/http/errors.ts";
import type { Dependencies } from "../../shared/module.ts";
import type { PostAccess } from "./access.ts";
import type { PostRepository } from "./repository.ts";
import { readNewPost, readPostUpdate } from "./validation.ts";

/** Below this many friends and groups the feed shows every public post, so a new account has something to read. */
const FEW_CONNECTIONS = 5;
/** Everyone else sees one in this many public posts from strangers. */
const DISCOVERY_STEP = 8;

export interface PageRequest {
  cursor: Cursor | null;
  limit: number;
}

export const createPostService = (
  repository: PostRepository,
  requireVisible: PostAccess,
  { hydratePosts, events, now }: Pick<Dependencies, "hydratePosts" | "events" | "now">,
) => {
  /** One row more than asked tells whether there is a next page. */
  const list = (viewer: number, { cursor, limit }: PageRequest, read: (slice: { viewer: number; cursor: Cursor | null; limit: number }) => Cursor[]): Page<Post> =>
    toPage(read({ viewer, cursor, limit: limit + 1 }), limit, (row) => row, (rows) => hydratePosts(rows.map((r) => r.id), viewer));

  const find = (postId: number, viewerId: number): Post => {
    const [post] = hydratePosts([postId], viewerId);
    if (!post) throw new NotFound();
    return post;
  };

  /** Sharing a share points to the original, so shares never nest. */
  const resolveOriginal = (postId: number, viewerId: number) => {
    requireVisible(postId, viewerId);
    const originalId = repository.originalId(postId);
    if (!originalId) throw new NotFound();
    const original = requireVisible(originalId, viewerId);
    if (!repository.isPublic(originalId)) throw new Forbidden();
    return original;
  };

  const requireMembership = (slug: string, viewerId: number) => {
    const group = repository.group(slug, viewerId);
    if (!group) throw new NotFound();
    if (group.role !== "member" && group.role !== "admin") throw new Forbidden();
    return group;
  };

  return {
    find,
    feed: (viewerId: number, page: PageRequest): Page<Post> => {
      const step = repository.countConnections(viewerId) < FEW_CONNECTIONS ? 1 : DISCOVERY_STEP;
      return list(viewerId, page, (slice) => repository.feed(slice, step));
    },
    saved: (viewerId: number, page: PageRequest): Page<Post> => list(viewerId, page, repository.saved),
    byAuthor: (username: string, viewerId: number, page: PageRequest): Page<Post> => {
      const authorId = repository.userId(username);
      if (!authorId) throw new NotFound();
      return list(viewerId, page, (slice) => repository.byAuthor(authorId, slice));
    },
    /** Empty for a private group the viewer has not joined. */
    inGroup: (slug: string, viewerId: number, page: PageRequest): Page<Post> => {
      const group = repository.group(slug, viewerId);
      if (!group) throw new NotFound();
      return list(viewerId, page, (slice) => repository.inGroup(group.id, slice));
    },

    create: (authorId: number, input: Record<string, unknown>): Post => {
      const draft = readNewPost(input);
      const group = draft.groupSlug ? requireMembership(draft.groupSlug, authorId) : null;
      const original = draft.sharedPostId ? resolveOriginal(draft.sharedPostId, authorId) : null;
      if (repository.countFreeMedia(draft.mediaIds, authorId) !== draft.mediaIds.length) throw new ValidationFailed({ mediaIds: "invalid" });

      const postId = repository.insert(
        {
          ...draft,
          sharedPostId: original?.id ?? null,
          // The group decides who can read the post; the stored audience only mirrors that.
          audience: group ? (group.isPrivate ? "friends" : "public") : draft.audience,
        },
        { authorId, groupId: group?.id ?? null, createdAt: now() },
      );
      events.emit({ type: "post.created", actorId: authorId, postId, groupId: group?.id ?? null });
      if (original) events.emit({ type: "post.shared", actorId: authorId, postId, originalAuthorId: original.authorId });
      return find(postId, authorId);
    },

    update: (postId: number, viewerId: number, input: Record<string, unknown>): Post => {
      const { authorId, groupId } = requireVisible(postId, viewerId);
      if (authorId !== viewerId) throw new Forbidden();
      const post = repository.state(postId)!;
      const update = readPostUpdate(input, { canBeEmpty: post.isShare === 1 || post.mediaCount > 0, hasBackground: post.background !== null });
      const text = update.text ?? post.text;
      repository.update(postId, text, groupId ? post.audience : update.audience ?? post.audience, text === post.text ? null : now());
      return find(postId, viewerId);
    },

    /** Returns the post as it was. */
    delete: (postId: number, viewerId: number): Post => {
      const post = find(postId, viewerId);
      const { authorId, groupId } = requireVisible(postId, viewerId);
      if (authorId !== viewerId && !(groupId && repository.isGroupAdmin(groupId, viewerId))) throw new Forbidden();
      if (groupId) events.emit({ type: "post.leaving_group", actorId: viewerId, postId, authorId, groupId });
      repository.delete(postId);
      events.emit({ type: "media.released", urls: post.media.map((m) => m.url) });
      return post;
    },

    save: (postId: number, viewerId: number) => {
      requireVisible(postId, viewerId);
      repository.save(viewerId, postId, now());
      return { isSaved: true };
    },
    /** Works for posts that became hidden too, so nobody is stuck with them. */
    unsave: (postId: number, viewerId: number) => {
      repository.unsave(viewerId, postId);
      return { isSaved: false };
    },
  };
};
export type PostService = ReturnType<typeof createPostService>;
