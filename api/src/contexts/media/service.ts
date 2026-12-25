import type { MediaItem } from "rukun-contract";
import { NotFound, ValidationFailed } from "../../shared/http/errors.ts";
import { createReader } from "../../shared/validation.ts";
import { readPicture } from "./pictures.ts";
import type { MediaRepository } from "./repository.ts";
import type { MediaStorage, StoredFile } from "./storage.ts";
import type { MediaStore } from "./store.ts";

export const MAX_ALT = 300;

interface Dependencies {
  repository: MediaRepository;
  storage: MediaStorage;
  store: MediaStore;
  maxImageBytes: number;
  now: () => number;
}

export const createMediaService = ({ repository, storage, store, maxImageBytes, now }: Dependencies) => ({
  /** Pictures small enough for a single request. Everything else goes through uploads/. */
  upload: async (ownerId: number, form: { file: unknown; alt: unknown }): Promise<MediaItem> => {
    const reader = createReader({ alt: form.alt });
    const alt = reader.text("alt", { max: MAX_ALT, optional: true });
    const file = form.file instanceof Blob && form.file.size > 0 ? form.file : null;
    if (!file) reader.fail("file", "required");
    else if (file.size > maxImageBytes) reader.fail("file", "too_long");
    reader.done();

    return store.withRoom(ownerId, file!.size, async () => {
      const picture = readPicture(new Uint8Array(await file!.arrayBuffer()));
      if (!picture) throw new ValidationFailed({ file: "invalid" });
      const { type, bytes, width, height } = picture;
      return store.add(type, bytes, { ownerId, width, height, alt, sizeBytes: bytes.length });
    });
  },
  open: async (viewerId: number, name: string): Promise<{ file: StoredFile; originalName: string | null }> => {
    const known = repository.findVisible(name, viewerId, now());
    const file = known && (await storage.find(name));
    if (!file) throw new NotFound();
    return { file, originalName: known.fileName };
  },
});
export type MediaService = ReturnType<typeof createMediaService>;
