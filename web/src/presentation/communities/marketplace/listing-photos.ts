import { moveItem, mutableStateOf, type Job, type ViewModelScope } from "compose-typescript";
import type { UploadHandle, UploadManager, UploadStatus } from "compose-typescript/files";
import type { ImagePresetName } from "compose-typescript/image";
import type { MediaItem, UploadCompletion } from "rukun-contract";
import { LISTING_LIMITS } from "../../../domain/communities/marketplace/listing.ts";

/** What this needs from createMediaUploads("listing"). */
export interface PhotoUploads {
  readonly manager: Pick<UploadManager<MediaItem>, "remove" | "dispose">;
  add(file: File, completion?: UploadCompletion): UploadHandle<MediaItem>;
}
export type PreparePhoto = (photo: File, quality: ImagePresetName, signal: AbortSignal) => Promise<File>;

export interface ListingPhoto {
  key: number;
  /** As chosen, for the preview and for sending it again in another quality. */
  file: File;
  /** null until the photo has the right size. */
  upload: UploadHandle<MediaItem> | null;
  /** This device cannot open the photo. */
  isUnreadable: boolean;
}
export type PhotoStatus = "preparing" | "unreadable" | UploadStatus;
export const statusOf = (photo: ListingPhoto): PhotoStatus => (photo.isUnreadable ? "unreadable" : photo.upload?.status ?? "preparing");

const BUSY: readonly PhotoStatus[] = ["preparing", "waiting", "uploading"];

export interface ListingPhotosOptions {
  scope: ViewModelScope;
  uploads: PhotoUploads;
  prepare: PreparePhoto;
  quality: ImagePresetName;
  /** What is known about a photo when it is sent. */
  describe: (photo: File) => string;
}

/** Photos of a new listing on their way to the server, in the order buyers will see them. */
export class ListingPhotos {
  private readonly list = mutableStateOf<readonly ListingPhoto[]>([]);
  private readonly chosenQuality;
  private readonly preparing = new Map<number, Job>();
  private nextKey = 1;

  constructor(private readonly options: ListingPhotosOptions) {
    this.chosenQuality = mutableStateOf(options.quality);
  }

  get all(): readonly ListingPhoto[] { return this.list.value; }
  get quality(): ImagePresetName { return this.chosenQuality.value; }
  /** Finished photos, in order. */
  get media(): MediaItem[] { return this.all.flatMap((photo) => photo.upload?.result ?? []); }
  get isBusy(): boolean { return this.all.some((photo) => BUSY.includes(statusOf(photo))); }
  /** Something waits for the person: a failed photo, or one that was paused. */
  get needsAttention(): boolean { return this.all.some((photo) => statusOf(photo) !== "done") && !this.isBusy; }
  get room(): number { return LISTING_LIMITS.photos - this.all.length; }

  add(files: readonly File[]): void {
    const added = files.slice(0, this.room).map((file): ListingPhoto => ({ key: this.nextKey++, file, upload: null, isUnreadable: false }));
    this.list.value = [...this.all, ...added];
    for (const photo of added) this.send(photo);
  }
  retry(photo: ListingPhoto): void {
    if (photo.upload) photo.upload.retry();
    else this.send(photo);
  }
  remove(photo: ListingPhoto): void {
    this.withdraw(photo);
    this.list.value = this.all.filter((other) => other.key !== photo.key);
  }
  /** The first one is the cover. */
  move(from: number, to: number): void {
    this.list.value = moveItem(this.all, from, to);
  }
  /** Photos that were sent already go again, in the new quality. */
  setQuality(quality: ImagePresetName): void {
    if (quality === this.quality) return;
    this.chosenQuality.value = quality;
    for (const photo of this.all) {
      this.withdraw(photo);
      this.send(photo);
    }
  }
  dispose(): void {
    this.options.uploads.manager.dispose();
  }

  private change(key: number, change: Partial<ListingPhoto>): void {
    this.list.value = this.all.map((photo) => (photo.key === key ? { ...photo, ...change } : photo));
  }
  private withdraw({ key, upload }: ListingPhoto): void {
    this.preparing.get(key)?.cancel();
    if (upload) this.options.uploads.manager.remove(upload);
  }
  private send({ key, file }: ListingPhoto): void {
    const { scope, uploads, prepare, describe } = this.options;
    this.change(key, { upload: null, isUnreadable: false });
    this.preparing.set(key, scope.launch(async (signal) => {
      try {
        const ready = await prepare(file, this.quality, signal);
        if (!signal.aborted) this.change(key, { upload: uploads.add(ready, { alt: describe(file) }) });
      } catch {
        if (!signal.aborted) this.change(key, { isUnreadable: true });
      }
    }));
  }
}
