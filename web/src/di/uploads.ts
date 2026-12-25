import { createUploadManager, type UploadHandle, type UploadManager } from "compose-typescript/files";
import type { MediaItem, UploadCompletion, UploadPurpose } from "rukun-contract";
import { createUploadTransport } from "../data/media/upload-transport.ts";
import { http } from "./network.ts";
import { session } from "./session.ts";

/** Sends files for one purpose. Large ones go in parts and continue after a lost connection. */
export interface MediaUploads {
  readonly manager: UploadManager<MediaItem>;
  /** What is known about the file, such as its description, goes along when it is complete. */
  add(file: File, completion?: UploadCompletion): UploadHandle<MediaItem>;
}
/** For a ViewModel. Call manager.dispose() in onCleared(). */
export const createMediaUploads = (purpose: UploadPurpose): MediaUploads => {
  // One account never continues the unfinished upload of another on the same device.
  const scope = `${session.me.value?.id ?? 0}:${purpose}`;
  const manager = createUploadManager<MediaItem>({ transport: createUploadTransport(http, purpose), scope });
  return {
    manager,
    add: (file, completion) => manager.add(file, { transport: createUploadTransport(http, purpose, completion) }),
  };
};
