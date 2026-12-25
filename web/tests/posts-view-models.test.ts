import type { ReactionSummary } from "rukun-contract";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CommentsViewModel } from "../src/presentation/posts/comments/comments-view-model.ts";
import { ComposerViewModel } from "../src/presentation/posts/composer/composer-view-model.ts";
import { FeedViewModel } from "../src/presentation/posts/feed/feed-view-model.ts";
import { PostPageViewModel } from "../src/presentation/posts/feed/post-page-view-model.ts";
import { PickerState } from "../src/presentation/posts/reactions/picker-state.ts";
import { StoriesViewModel } from "../src/presentation/posts/stories/stories-view-model.ts";
import { StoryViewerViewModel } from "../src/presentation/posts/stories/story-viewer-view-model.ts";
import { EMPTY_DRAFT } from "../src/domain/posts/post-draft.ts";
import { comment, defer, fakePrepare, fakeServices, file, page, photo, story, tray } from "./posts-support.ts";
import { me, post, settle } from "./support.ts";

afterEach(() => void vi.useRealTimers());

const reacted = (mine: ReactionSummary["mine"], total: number): ReactionSummary => ({ total, top: mine ? [mine] : [], mine });

describe("PostStore", () => {
  it("shows a reaction at once and goes back when the server fails", async () => {
    const { store, notify } = fakeServices({ posts: { react: async () => { throw new Error("cut off"); } } });
    const entry = store.track(post(1));
    store.react(entry, "love");
    expect(entry.post.value.reactions).toEqual(reacted("love", 1));
    await settle();
    expect(entry.post.value.reactions).toEqual(reacted(null, 0));
    expect(notify).toHaveBeenCalledWith("action_failed");
  });

  it("sends quick changes one after another and only keeps the last answer", async () => {
    const first = defer<ReactionSummary>();
    const react = vi.fn().mockReturnValueOnce(first.promise).mockResolvedValueOnce(reacted("wow", 5));
    const { store } = fakeServices({ posts: { react } });
    const entry = store.track(post(1));
    store.react(entry, "like");
    store.react(entry, null);
    store.react(entry, "wow");
    // Loading the same post meanwhile does not undo the choice.
    store.track(post(1, { text: "New" }));
    expect([entry.post.value.text, entry.post.value.reactions.mine]).toEqual(["New", "wow"]);
    first.resolve(reacted("like", 1));
    await settle();
    expect(react.mock.calls).toEqual([[1, "like"], [1, "wow"]]);
    expect(entry.post.value.reactions).toEqual(reacted("wow", 5));
  });

  it("keeps one entry per post, also for the original inside a share", async () => {
    const { store } = fakeServices({ posts: { create: async () => post(3, { shared: post(1), isMine: true }) } });
    const original = store.track(post(1));
    store.track(post(2, { shared: post(1, { text: "Edited" }) }));
    expect(original.post.value.text).toBe("Edited");
    await store.share(original.post.value, { text: "", audience: "friends" });
    expect(original.post.value.shareCount).toBe(1);
  });
});

describe("FeedViewModel", () => {
  it("adds new posts to the feed they belong to and drops deleted ones", async () => {
    let next = post(9, { isMine: true });
    const { store } = fakeServices({ posts: { create: async () => next, remove: async () => {} } });
    const home = new FeedViewModel(store, async () => page([post(1), post(2)]), { composer: {} });
    const group = new FeedViewModel(store, async () => page([]), { composer: { groupSlug: "coffee" } });
    await settle();
    await store.create({ text: "a", audience: "public" });
    next = post(10, { group: { slug: "coffee", name: "Coffee" } });
    await store.create({ text: "b", audience: "public" });
    await store.remove(store.find(1)!);
    expect(home.pager.items.map((e) => e.id)).toEqual([9, 2]);
    expect(group.pager.items.map((e) => e.id)).toEqual([10]);
  });

  it("removes a post from the saved list, and returns it when that fails", async () => {
    const answer = defer<boolean>();
    const { store } = fakeServices({ posts: { setSaved: () => answer.promise } });
    const saved = new FeedViewModel(store, async () => page([post(1, { isSaved: true })]), { savedOnly: true });
    await settle();
    store.setSaved(store.find(1)!, false);
    expect(saved.pager.items).toHaveLength(0);
    answer.reject(new Error("cut off"));
    await settle();
    expect(saved.pager.items).toHaveLength(1);
  });

  it("only reloads after a long absence", async () => {
    vi.useFakeTimers();
    const source = vi.fn(async () => page([post(1)]));
    const feed = new FeedViewModel(fakeServices().store, source);
    feed.refreshIfOlderThan(1000);
    expect(source).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1500);
    feed.refreshIfOlderThan(1000);
    expect(source).toHaveBeenCalledTimes(2);
  });
});

describe("a feed after a reload", () => {
  /** Two posts per page. */
  const pages = (...ids: number[]) => vi.fn(async (cursor: string | null) => {
    const at = Number(cursor ?? 0);
    return page(ids.slice(at, at + 2).map((id) => post(id)), at + 2 < ids.length ? String(at + 2) : null);
  });
  const reload = async (source: ReturnType<typeof pages>, resume: { count: number; firstId: number }) => {
    const feed = new FeedViewModel(fakeServices().store, source, { resume });
    await settle();
    return { feed, ids: () => feed.pager.items.map((e) => e.id), waiting: () => feed.newer.value.map((e) => e.id) };
  };

  it("has the same posts again, and offers what came since", async () => {
    const source = pages(9, 8, 7, 6, 5, 4, 3, 2, 1);
    const { feed, ids, waiting } = await reload(source, { count: 4, firstId: 7 });
    expect([ids(), waiting(), feed.pager.hasMore]).toEqual([[7, 6, 5, 4], [9, 8], true]);
    expect(feed.extent).toEqual({ count: 4, firstId: 7 });
    feed.pager.loadMore();
    await settle();
    expect(ids()).toEqual([7, 6, 5, 4, 3, 2]);
    // From now on it is a feed like any other.
    feed.refresh();
    await settle();
    expect(ids()).toEqual([9, 8]);
  });

  it("starts at the top when the first post is gone", async () => {
    const { ids, waiting } = await reload(pages(9, 8, 6, 5, 4), { count: 3, firstId: 7 });
    expect([ids(), waiting()]).toEqual([[9, 8, 6, 5], []]);
  });

  it("tries again after a failure", async () => {
    const source = pages(3, 2, 1);
    source.mockRejectedValueOnce(new Error("cut off"));
    const { feed, ids } = await reload(source, { count: 3, firstId: 3 });
    expect(ids()).toEqual([]);
    feed.pager.retry();
    await settle();
    expect(ids()).toEqual([3, 2, 1]);
  });
});

describe("newer posts", () => {
  const create = async (...pages: number[][]) => {
    vi.useFakeTimers();
    const source = vi.fn(async () => page((pages.length > 1 ? pages.shift()! : pages[0]).map((id) => post(id))));
    const services = fakeServices({ posts: { create: async () => post(50, { isMine: true }), remove: async () => {} } });
    const feed = new FeedViewModel(services.store, source, { composer: {} });
    await vi.advanceTimersByTimeAsync(0);
    const look = async () => {
      await vi.advanceTimersByTimeAsync(1000);
      feed.lookForNewer(1000);
      await vi.advanceTimersByTimeAsync(0);
    };
    return { ...services, feed, source, look, ids: () => feed.pager.items.map((e) => e.id), waiting: () => feed.newer.value.map((e) => e.id) };
  };

  it("wait until they are asked for, also below a post written here", async () => {
    const { store, feed, source, look, ids, waiting } = await create([2, 1], [50, 4, 3, 2, 1]);
    feed.lookForNewer(1000);
    expect(source).toHaveBeenCalledTimes(1);
    await store.create({ text: "a", audience: "public" });
    await look();
    expect([ids(), waiting()]).toEqual([[50, 2, 1], [4, 3]]);
    await store.remove(store.find(4)!);
    feed.showNewer();
    expect([ids(), waiting()]).toEqual([[3, 50, 2, 1], []]);
  });

  it("start the list over when there may be more in between", async () => {
    const { feed, look, ids, waiting } = await create([2, 1], [9, 8], [9, 8]);
    await look();
    expect(waiting()).toEqual([9, 8]);
    feed.showNewer();
    await vi.advanceTimersByTimeAsync(0);
    expect([ids(), waiting()]).toEqual([[9, 8], []]);
  });
});

describe("PostPageViewModel", () => {
  it("shows a known post right away and a missing one as null", async () => {
    const { store, posts } = fakeServices({ posts: { find: async (id: number) => (id === 1 ? post(1, { text: "Fresh" }) : null) } });
    const entry = store.track(post(1));
    const known = new PostPageViewModel(1, posts, store);
    expect(known.entry.value).toEqual({ status: "success", data: entry });
    const missing = new PostPageViewModel(5, posts, store);
    expect(missing.entry.value.status).toBe("loading");
    await settle();
    expect(entry.post.value.text).toBe("Fresh");
    expect([missing.entry.value, new PostPageViewModel(NaN, posts, store).entry.value]).toEqual([
      { status: "success", data: null }, { status: "success", data: null },
    ]);
  });
});

describe("CommentsViewModel", () => {
  const create = (repository: object) => {
    const services = fakeServices({ comments: repository });
    const entry = services.store.track(post(1, { commentCount: 2 }));
    return { ...services, entry, vm: new CommentsViewModel(1, services.comments, services.store, services.notify) };
  };

  it("pages, adds on top without duplicates, and counts on the post", async () => {
    const { vm, entry } = create({
      list: async (_post: number, _parent: number | null, cursor: string | null) => (cursor ? page([comment(9), comment(2)]) : page([comment(1)], "c")),
      add: async () => comment(9, { author: me }),
    });
    await settle();
    vm.top.draft.value = "  Hello ";
    await vm.send(vm.top);
    vm.top.pager.loadMore();
    await settle();
    expect(vm.top.comments.value.map((c) => c.id)).toEqual([9, 1, 2]);
    expect([vm.top.draft.value, entry.post.value.commentCount]).toEqual(["", 3]);
  });

  it("keeps the text when sending fails, and ignores empty text", async () => {
    const add = vi.fn(async () => { throw new Error("cut off"); });
    const { vm, notify } = create({ add });
    await vm.send(vm.top);
    expect(add).not.toHaveBeenCalled();
    vm.top.draft.value = "Hello";
    await vm.send(vm.top);
    expect([vm.top.draft.value, vm.top.isSending.value, notify.mock.calls]).toEqual(["Hello", false, [["action_failed"]]]);
  });

  it("puts replies at the end, and removing a comment takes its replies along", async () => {
    const parent = comment(1, { replyCount: 1 });
    const { vm, entry } = create({
      list: async (_post: number, parentId: number | null) => page(parentId ? [comment(5, { parentId })] : [parent]),
      add: async (_post: number, c: { parentId: number }) => comment(6, { parentId: c.parentId }),
      remove: async () => {},
      react: async () => { throw new Error("cut off"); },
    });
    const thread = vm.openReplies(parent);
    await settle();
    thread.draft.value = "Agreed";
    await vm.send(thread);
    expect(thread.comments.value.map((c) => c.id)).toEqual([5, 6]);
    expect(vm.top.comments.value[0].replyCount).toBe(2);
    vm.react(thread.comments.value[0], "haha");
    expect(thread.comments.value[0].reactions.mine).toBe("haha");
    await settle();
    expect(thread.comments.value[0].reactions.mine).toBeNull();
    await vm.remove(vm.top.comments.value[0]);
    expect([vm.top.comments.value.length, entry.post.value.commentCount]).toEqual([0, 0]);
  });
});

describe("ComposerViewModel", () => {
  it("refuses an empty post, waits for files, and retries a failed upload", async () => {
    const upload = vi.fn().mockRejectedValueOnce(new Error("refused")).mockResolvedValueOnce(photo(7));
    const create = vi.fn(async () => post(4));
    const onDone = vi.fn();
    const vm = new ComposerViewModel(fakeServices({ posts: { create }, upload }), { prepare: fakePrepare(), onDone });
    await vm.publish();
    expect([vm.problem.value, vm.canPublish]).toEqual(["empty", false]);
    vm.attachments.add({ files: [file("a.png")], rejected: [] });
    expect(vm.canPublish).toBe(false);
    await settle();
    const [attachment] = vm.attachments.items;
    expect([attachment.hasFailed, vm.canPublish]).toEqual([true, false]);
    attachment.upload!.retry();
    await settle();
    expect(vm.canPublish).toBe(true);
    await vm.publish();
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ mediaIds: [7], text: "", audience: "friends", background: null }));
    expect([onDone.mock.calls.length, vm.attachments.items.length]).toEqual([1, 0]);
  });

  it("keeps the draft and the dialog when publishing fails", async () => {
    const onDone = vi.fn();
    const vm = new ComposerViewModel(fakeServices({ posts: { create: async () => { throw new Error("cut off"); } } }), { onDone });
    vm.edit({ text: "Hello", background: "berry" });
    await vm.publish();
    expect([onDone.mock.calls.length, vm.problem.value, vm.draft.value.text, vm.isPublishing.value]).toEqual([0, "failed", "Hello", false]);
    vm.edit({ text: "a".repeat(150) });
    expect(vm.background).toBeNull();
  });

  it("asks before throwing something away, and only then", () => {
    const onDone = vi.fn();
    const vm = new ComposerViewModel(fakeServices(), { onDone });
    vm.edit({ audience: "public" });
    vm.close();
    expect([onDone.mock.calls.length, vm.isAskingToDiscard.value]).toEqual([1, false]);
    vm.edit({ location: "Bandung" });
    vm.close();
    expect([onDone.mock.calls.length, vm.isAskingToDiscard.value]).toEqual([1, true]);
    vm.keepWriting();
    expect([vm.isAskingToDiscard.value, vm.draft.value.location]).toEqual([false, "Bandung"]);
    vm.close();
    vm.discard();
    expect([onDone.mock.calls.length, vm.isAskingToDiscard.value, vm.draft.value]).toEqual([2, false, { ...EMPTY_DRAFT, audience: "public" }]);
  });

  it("only calls files unsaved, because the text comes back by itself", () => {
    const vm = new ComposerViewModel(fakeServices(), { prepare: fakePrepare() });
    vm.edit({ text: "Hello" });
    expect(vm.isUnsaved).toBe(false);
    vm.attachments.add({ files: [file("a.png")], rejected: [] });
    expect(vm.isUnsaved).toBe(true);
  });
});

describe("stories", () => {
  it("marks stories as seen once and adds new ones in front", async () => {
    const markSeen = vi.fn(async () => {});
    const vm = new StoriesViewModel({ trays: async () => [tray(2, [story(1), story(2)])], markSeen, create: async () => story(9), remove: async () => {} }, vi.fn());
    vm.load();
    await settle();
    vm.markSeen(1);
    vm.markSeen(1);
    vm.markSeen(2);
    await vm.create({ text: "Hello" }, me);
    expect(markSeen.mock.calls).toEqual([[1], [2]]);
    const { trays } = vm;
    expect(trays.value.status === "success" && trays.value.data.map((t) => [t.author.id, t.allSeen])).toEqual([[me.id, false], [2, true]]);
    await vm.remove(9);
    expect(trays.value.status === "success" && trays.value.data).toHaveLength(1);
  });

  it("plays from the first unseen story, across people, and ends", () => {
    const seen: number[] = [], end = vi.fn();
    const trays = [tray(2, [story(1, { isSeen: true }), story(2)]), tray(3, [story(3)])];
    const vm = new StoryViewerViewModel(trays, 2, (id) => seen.push(id), end);
    vm.start();
    vm.tick(2500);
    expect([vm.story.id, vm.progress]).toEqual([2, 0.5]);
    vm.hold();
    vm.tick(9000);
    expect(vm.progress).toBe(0.5);
    vm.release();
    vm.tick(2500);
    expect([vm.story.id, vm.progress]).toEqual([3, 0]);
    vm.previous();
    vm.previous();
    vm.previous();
    expect(vm.story.id).toBe(1);
    vm.togglePause();
    vm.tick(9000);
    expect(vm.story.id).toBe(1);
    vm.next(); vm.next(); vm.next();
    expect(end).toHaveBeenCalledOnce();
    expect(seen).toEqual([2, 3, 2, 1, 1, 2, 3]);
  });
});

describe("video stories", () => {
  const video = photo(5, { kind: "video", durationMs: 20_000 });

  it("take as long as the video, which is their clock", () => {
    const vm = new StoryViewerViewModel([tray(2, [story(1, { media: video }), story(2)])], 2, () => {}, () => {});
    vm.tick(9000);
    expect([vm.progress, vm.video?.id]).toEqual([0, 5]);
    vm.followVideo(5000, null);
    expect(vm.progress).toBe(0.25);
    vm.followVideo(5000, 10_000);
    expect(vm.progress).toBe(0.5);
    vm.next();
    expect([vm.progress, vm.video]).toEqual([0, null]);
    vm.tick(5000);
  });

  it("go on by themselves when the video cannot be played", () => {
    const end = vi.fn();
    const vm = new StoryViewerViewModel([tray(2, [story(1, { media: video })])], 2, () => {}, end);
    vm.followVideo(3000, null);
    vm.skipVideo();
    expect([vm.progress, vm.video]).toEqual([0, null]);
    vm.tick(5000);
    expect(end).toHaveBeenCalledOnce();
  });
});

describe("PickerState", () => {
  it("opens after resting the mouse or holding a finger, and swallows the click that ends a hold", () => {
    vi.useFakeTimers();
    const picker = new PickerState();
    picker.hover();
    picker.leave();
    vi.advanceTimersByTime(1000);
    expect(picker.isOpen.value).toBe(false);
    picker.press();
    vi.advanceTimersByTime(100);
    picker.release();
    vi.advanceTimersByTime(1000);
    expect([picker.isOpen.value, picker.takeHold()]).toEqual([false, false]);
    picker.press();
    vi.advanceTimersByTime(500);
    picker.release();
    expect([picker.isOpen.value, picker.takeHold(), picker.takeHold()]).toEqual([true, true, false]);
  });
});
