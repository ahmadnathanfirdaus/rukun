import { flushSync, mutableStateOf } from "compose-typescript";
import type { UploadHandle, UploadStatus } from "compose-typescript/files";
import type { MediaItem } from "rukun-contract";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { ListingDraft } from "../src/domain/communities/marketplace/listing.ts";
import type { PreparePhoto } from "../src/presentation/communities/marketplace/listing-photos.ts";
import { NewListingViewModel } from "../src/presentation/communities/marketplace/new-listing-view-model.ts";
import { PhotoPicker } from "../src/presentation/communities/marketplace/photo-picker.ts";
import { buttonIn, loadParts, renderSignedIn, settle } from "./communities-support.ts";

const draft: ListingDraft = { title: "Wooden table", price: "250000", city: "Solo", category: "home", condition: "good", description: "" };
const file = (name: string, type = "image/png") => new File(["x"], name, { type });

/** Uploads that wait until the test finishes or fails them. */
const createFakeUploads = () => {
  const sent: { file: File; alt?: string; finish(): void; fail(): void; status(): UploadStatus }[] = [];
  const remove = vi.fn((upload: UploadHandle<MediaItem>) => upload.cancel());
  const add = (file: File, completion?: { alt?: string }): UploadHandle<MediaItem> => {
    const status = mutableStateOf<UploadStatus>("uploading");
    const result = mutableStateOf<MediaItem | null>(null);
    const id = sent.length + 1;
    sent.push({
      file, alt: completion?.alt, status: () => status.value,
      finish: () => { result.value = { id, kind: "image", url: `/p/${file.name}`, width: 9, height: 9, alt: "" }; status.value = "done"; },
      fail: () => { status.value = "failed"; },
    });
    return {
      id: String(id), file, progress: 0.5, sentBytes: 0, error: null,
      get status() { return status.value; },
      get result() { return result.value; },
      pause: () => { status.value = "paused"; },
      resume: () => { status.value = "uploading"; },
      retry: () => { status.value = "uploading"; },
      cancel: () => { status.value = "cancelled"; },
    };
  };
  const dispose = vi.fn();
  return { sent, remove, dispose, uploads: { add, manager: { remove, dispose } } };
};
const create = (prepare: PreparePhoto = async (photo) => photo) => {
  const fake = createFakeUploads();
  const saved = vi.fn(async () => ({ outcome: "ok" as const, value: {} }));
  const onSaved = vi.fn();
  const vm = new NewListingViewModel({ listings: { create: saved } as never, uploads: fake.uploads, prepare, quality: "high", onSaved });
  for (const field of Object.keys(draft) as (keyof typeof draft)[]) vm.form.set(field, draft[field]);
  return { ...fake, vm, saved, onSaved };
};
const names = (vm: NewListingViewModel) => vm.photos.all.map((photo) => photo.file.name);

const UNFINISHED = "Ada foto yang belum terunggah. Lanjutkan, ulangi, atau hapus dulu.";

describe("photos of a new listing", () => {
  it("wait for each other, and are saved in the order buyers will see", async () => {
    const { vm, sent, saved, onSaved } = create();
    vm.addPhotos([file("a.png"), file("b.png"), file("c.png")]);
    await settle();
    sent[1].finish();
    void vm.form.submit();
    await settle();
    expect([vm.photos.isBusy, vm.form.error, saved.mock.calls.length]).toEqual([true, UNFINISHED, 0]);
    sent[0].finish();
    sent[2].finish();
    vm.photos.move(2, 0);
    expect(names(vm)).toEqual(["c.png", "a.png", "b.png"]);
    void vm.form.submit();
    await settle();
    expect(saved).toHaveBeenCalledWith(expect.objectContaining({ price: 250_000, mediaIds: [3, 1, 2] }));
    expect(onSaved).toHaveBeenCalledOnce();
    // Nothing is lost anymore, so nothing holds the person back.
    expect(vm.isStarted.value).toBe(false);
  });

  it("are prepared in the chosen quality, and sent again when it changes", async () => {
    const prepare = vi.fn<PreparePhoto>(async (photo, quality) => file(`${quality}-${photo.name}`));
    const { vm, sent, remove } = create(prepare);
    vm.addPhotos([file("a.png")]);
    await settle();
    expect([sent[0].file.name, sent[0].alt]).toEqual(["high-a.png", "Wooden table"]);
    sent[0].finish();
    vm.photos.setQuality("small");
    expect([remove.mock.calls.length, vm.photos.media]).toEqual([1, []]);
    await settle();
    expect(sent[1].file.name).toBe("small-a.png");
    expect(names(vm)).toEqual(["a.png"]);
  });

  it("hold the listing back while one failed, is paused, or cannot be opened", async () => {
    const { vm, sent, saved } = create(async (photo) => {
      if (photo.name === "broken.png") throw new Error("not a picture");
      return photo;
    });
    vm.addPhotos([file("a.png"), file("broken.png")]);
    await settle();
    sent[0].fail();
    void vm.form.submit();
    expect(vm.form.errors).toEqual({ mediaIds: UNFINISHED });
    vm.removePhoto(vm.photos.all[1]);
    vm.retryPhoto(vm.photos.all[0]);
    expect([vm.photos.isBusy, vm.form.values]).toEqual([true, { ...draft, mediaIds: null }]);
    vm.photos.all[0].upload!.pause();
    void vm.form.submit();
    expect(vm.form.errors).toEqual({ mediaIds: UNFINISHED });
    vm.resumePhoto(vm.photos.all[0]);
    sent[0].finish();
    void vm.form.submit();
    await settle();
    expect(saved).toHaveBeenCalledOnce();
  });

  it("stop with the page, also while they are being prepared", async () => {
    let signal!: AbortSignal;
    const { vm, sent, dispose } = create((photo, _quality, s) => { signal = s; return new Promise((done) => setTimeout(() => done(photo), 5)); });
    vm.addPhotos([file("a.png")]);
    vm.clear();
    await settle(10);
    expect([signal.aborted, dispose.mock.calls.length, sent.length]).toEqual([true, 1, 0]);
  });
});

beforeAll(loadParts);
describe("photo picker", () => {
  const open = async () => {
    const parts = create();
    const screen = renderSignedIn(() => PhotoPicker(parts.vm));
    await settle();
    return { ...parts, ...screen };
  };

  it("takes pasted pictures, up to the limit", async () => {
    const { vm, container, dispose } = await open();
    expect(container.textContent).toContain("Seret foto ke sini");
    const paste = async (files: File[]) => {
      document.dispatchEvent(Object.assign(new Event("paste", { bubbles: true, cancelable: true }), { clipboardData: { files, types: ["Files"] } }));
      await settle();
    };
    await paste([file("a.png"), file("notes.txt", "text/plain")]);
    expect(names(vm)).toEqual(["a.png"]);
    await paste(Array.from({ length: 9 }, (_, i) => file(`${i}.png`)));
    expect([vm.photos.all.length, buttonIn(container, "Tambah foto").disabled]).toEqual([8, true]);
    dispose();
  });

  it("shows the cover, and moves photos from the keyboard with their handle", async () => {
    const { vm, sent, container, dispose } = await open();
    vm.addPhotos([file("a.png"), file("b.png")]);
    await settle();
    for (const upload of sent) upload.finish();
    flushSync();
    const tiles = () => [...container.querySelectorAll("li")];
    const covers = () => tiles().map((tile) => tile.textContent!.includes("Sampul"));
    expect(covers()).toEqual([true, false]);
    const handle = container.querySelector<HTMLElement>("[aria-label='Pindahkan foto b.png']")!;
    expect(handle.getAttribute("aria-description")).toContain("Spasi untuk meletakkan");
    handle.focus();
    for (const key of [" ", "ArrowLeft", " "]) {
      document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
      flushSync();
    }
    expect([names(vm), covers()]).toEqual([["b.png", "a.png"], [true, false]]);
    expect(document.activeElement!.getAttribute("aria-label")).toBe("Pindahkan foto b.png");
    expect(tiles()[0].querySelector("img")!.getAttribute("src")).toBe("/p/b.png");
    dispose();
  });

  it("has nothing to move with a single photo", async () => {
    const { vm, container, dispose } = await open();
    vm.addPhotos([file("a.png")]);
    await settle();
    expect(container.querySelector("[aria-label^='Pindahkan']")).toBeNull();
    dispose();
  });

  it("offers to pause, continue, and retry each photo", async () => {
    const { vm, sent, container, dispose } = await open();
    vm.addPhotos([file("a.png")]);
    await settle();
    const click = (label: string) => { buttonIn(container, label).click(); flushSync(); };
    expect(container.querySelector("progress")!.value).toBe(0.5);
    click("Jeda unggahan a.png");
    expect(sent[0].status()).toBe("paused");
    click("Lanjutkan unggahan a.png");
    sent[0].fail();
    flushSync();
    expect(container.textContent).toContain("Gagal diunggah");
    click("Unggah ulang a.png");
    expect(sent[0].status()).toBe("uploading");
    click("Hapus foto a.png");
    expect([names(vm), sent[0].status()]).toEqual([[], "cancelled"]);
    dispose();
  });
});
