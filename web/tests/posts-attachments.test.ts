import { ViewModelScope, flushSync } from "compose-typescript";
import type { MediaItem, UploadCompletion } from "rukun-contract";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MediaAttachments } from "../src/presentation/posts/media/attachments.ts";
import { MediaProblemError, prepareOnDevice, type PrepareMedia } from "../src/presentation/posts/media/prepare-media.ts";
import { StoryComposerViewModel } from "../src/presentation/posts/stories/story-composer-view-model.ts";
import { defer, fakePrepare, fakeUploads, file, photo, type FakeUpload } from "./posts-support.ts";
import { settle } from "./support.ts";

beforeEach(() => localStorage.clear());

const create = (p: { upload?: FakeUpload; prepare?: Partial<PrepareMedia>; limit?: number } = {}) => {
  let id = 0;
  const upload = vi.fn<FakeUpload>(p.upload ?? (async () => photo(++id)));
  const uploads = fakeUploads(upload)();
  const attachments = new MediaAttachments({ scope: new ViewModelScope(false), uploads: () => uploads, limit: p.limit ?? 10, prepare: fakePrepare(p.prepare) });
  const add = (...files: File[]) => attachments.add({ files, rejected: [] });
  return { attachments, upload, uploads, add, ids: () => attachments.items.map((a) => a.mediaId) };
};

describe("MediaAttachments", () => {
  it("sends the poster of a video first, and what is known about the video with it", async () => {
    const { add, upload, uploads, ids } = create();
    add(file("clip.mp4"));
    await settle();
    await settle();
    expect(upload.mock.calls.map(([sent, completion]) => [sent.name, completion])).toEqual([
      ["poster.png", undefined], ["clip.mp4", { durationMs: 9000, width: 640, height: 360, posterMediaId: 1 }],
    ]);
    // The poster is no attachment of its own.
    expect([ids(), uploads.manager.uploads.length]).toEqual([[2], 1]);
  });

  it("sends a video without a poster when there is none, or when it does not arrive", async () => {
    const seen: (UploadCompletion | undefined)[] = [];
    const upload: FakeUpload = async (sent, completion) => {
      if (sent.name === "poster.png") throw new Error("refused");
      seen.push(completion);
      return photo(7);
    };
    const { add, ids } = create({ upload });
    add(file("clip.mp4"));
    await settle();
    await settle();
    expect([ids(), seen[0]?.posterMediaId]).toEqual([[7], null]);
    const unknown = create({ prepare: { video: async () => ({ poster: null, durationMs: null, width: null, height: null }) } });
    unknown.add(file("clip.mp4"));
    await settle();
    expect([unknown.ids(), unknown.upload.mock.calls[0][1]]).toEqual([[1], { durationMs: null, width: undefined, height: undefined }]);
  });

  it("only takes as many as fit, and says what it left out", async () => {
    const { attachments, add } = create({ limit: 2 });
    attachments.add({ files: [file("a.png"), file("b.png"), file("c.png")], rejected: [{ file: file("notes.txt"), reason: "type" }] });
    expect(attachments.items.map((a) => a.file.name)).toEqual(["a.png", "b.png"]);
    expect(attachments.rejected.value).toEqual([{ name: "notes.txt", reason: "type" }, { name: "c.png", reason: "count" }]);
    attachments.remove(attachments.items[0]);
    add(file("d.png"));
    expect([attachments.items.map((a) => a.file.name), attachments.rejected.value]).toEqual([["b.png", "d.png"], []]);
  });

  it("sends photos again at another quality, but no videos", async () => {
    const prepare = vi.fn(async (sent: File) => sent);
    const { attachments, add, upload, uploads, ids } = create({ prepare: { photo: prepare } });
    add(file("a.png"), file("clip.mp4"));
    await settle();
    await settle();
    attachments.chooseQuality("small");
    expect(ids()[0]).toBeNull();
    await settle();
    expect(prepare.mock.calls.map((call) => (call as unknown[])[1])).toEqual(["high", "small"]);
    expect(upload.mock.calls.filter(([sent]) => sent.name === "clip.mp4")).toHaveLength(1);
    expect([ids().every((id) => id !== null), uploads.manager.uploads.length]).toEqual([true, 2]);
  });

  it("keeps the reason why a file cannot be sent, and can try it again", async () => {
    const prepare = vi.fn<PrepareMedia["photo"]>().mockRejectedValueOnce(new MediaProblemError("photo_size")).mockImplementation(async (sent) => sent);
    const { attachments, add, upload, ids } = create({ prepare: { photo: prepare } });
    add(file("a.png"));
    await settle();
    const [attachment] = attachments.items;
    expect([attachment.problem, attachment.hasFailed, upload.mock.calls.length]).toEqual(["photo_size", true, 0]);
    attachments.retry(attachment);
    await settle();
    expect([attachment.problem, ids()]).toEqual([null, [1]]);
  });

  it("forgets what was cancelled, and what was removed while it was prepared", async () => {
    const { attachments, add, upload } = create({ upload: () => new Promise<MediaItem>(() => {}) });
    add(file("a.png"));
    await settle();
    attachments.items[0].upload!.cancel();
    expect(attachments.items).toHaveLength(0);

    const slow = defer<File>();
    const second = create({ prepare: { photo: () => slow.promise } });
    second.add(file("b.png"));
    second.attachments.remove(second.attachments.items[0]);
    slow.resolve(file("b.png"));
    await settle();
    expect([upload.mock.calls.length, second.upload.mock.calls.length]).toEqual([1, 0]);
  });
});

describe("order and uploads", () => {
  it("moves a photo to another place", async () => {
    const { attachments, add, ids } = create();
    add(file("a.png"), file("b.png"), file("c.png"));
    await settle();
    attachments.move(2, 0);
    expect([attachments.items.map((a) => a.file.name), ids()]).toEqual([["c.png", "a.png", "b.png"], [3, 1, 2]]);
  });

  it("only asks for the queue when there is a file, and again after the code for it could not be downloaded", async () => {
    const queue = fakeUploads(async () => photo(1))();
    const uploads = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue(queue);
    const attachments = new MediaAttachments({ scope: new ViewModelScope(false), uploads, limit: 10, prepare: fakePrepare() });
    expect(uploads).not.toHaveBeenCalled();
    attachments.add({ files: [file("a.png")], rejected: [] });
    await settle();
    const [attachment] = attachments.items;
    expect(attachment.hasFailed).toBe(true);
    attachments.retry(attachment);
    await settle();
    expect(attachment.mediaId).toBe(1);
  });
});

it("refuses a video that is too large or of another type before opening it", async () => {
  const { signal } = new AbortController();
  const large = file("film.mp4");
  Object.defineProperty(large, "size", { value: 201 * 1024 * 1024 });
  await expect(prepareOnDevice.video(large, signal)).rejects.toMatchObject({ problem: "size" });
  const other = new File(["x"], "film.avi", { type: "video/x-msvideo" });
  await expect(prepareOnDevice.video(other, signal)).rejects.toMatchObject({ problem: "type" });
});

describe("StoryComposerViewModel", () => {
  it("shares one video, and asks before throwing it away", async () => {
    const share = vi.fn(async () => {}), done = vi.fn();
    const createUploads = vi.fn(fakeUploads(async () => photo(3)));
    const vm = new StoryComposerViewModel(createUploads, share, done, fakePrepare());
    vm.attachments.add({ files: [file("clip.mp4")], rejected: [] });
    expect(vm.canSubmit).toBe(false);
    vm.close();
    expect([vm.isAskingToDiscard.value, done.mock.calls.length]).toEqual([true, 0]);
    vm.isAskingToDiscard.value = false;
    await settle();
    await settle();
    await vm.submit();
    flushSync();
    expect(createUploads.mock.calls).toEqual([["story"]]);
    expect(share).toHaveBeenCalledWith({ text: null, background: null, mediaId: 3 });
    expect(done).toHaveBeenCalledOnce();
  });
});
