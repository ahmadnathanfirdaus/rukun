import type { MediaItem } from "rukun-contract";
import { StorageFull } from "../../shared/http/errors.ts";
import { FILE_TYPES, type FileType } from "./content/file-types.ts";
import type { MediaRepository, NewMedia } from "./repository.ts";
import type { MediaStorage } from "./storage.ts";

/** A file whose database row is still missing after this long was left behind by a crash. */
const LOOSE_FILE_MS = 60 * 60 * 1000;
/** Long enough to finish writing a post after picking its pictures. */
const UNUSED_MS = 24 * 60 * 60 * 1000;

interface Dependencies {
  repository: MediaRepository;
  storage: MediaStorage;
  storageBytes: number;
  now: () => number;
}

/** Keeps the files on disk and their rows in the database together. */
export const createMediaStore = ({ repository, storage, storageBytes, now }: Dependencies) => {
  /** Bytes per person that are being saved right now and are not in the database yet. */
  const arriving = new Map<number, number>();
  const deleteFiles = async (names: string[]): Promise<void> => {
    for (const name of names) {
      await storage.remove(name);
      repository.forgetFile(name);
    }
  };

  const store = {
    /** Throws when this person has no room left for so many bytes. */
    requireRoom: (ownerId: number, bytes: number): void => {
      if (repository.storedBytes(ownerId) + (arriving.get(ownerId) ?? 0) + bytes > storageBytes) throw new StorageFull();
    },
    /** Keeps room for so many bytes while `work` saves them, so files sent at the same moment cannot all use the same space. */
    withRoom: async <T>(ownerId: number, bytes: number, work: () => Promise<T>): Promise<T> => {
      store.requireRoom(ownerId, bytes);
      arriving.set(ownerId, (arriving.get(ownerId) ?? 0) + bytes);
      try {
        return await work();
      } finally {
        const left = arriving.get(ownerId)! - bytes;
        if (left) arriving.set(ownerId, left);
        else arriving.delete(ownerId);
      }
    },
    /** `source` is the content itself, or the path of a file to take over. */
    add: async (type: FileType, source: Uint8Array | string, media: Omit<NewMedia, "name" | "kind" | "mimeType">): Promise<MediaItem> => {
      const name = storage.newName(type);
      repository.expectFile(name, now());
      if (typeof source === "string") await storage.adopt(name, source);
      else await storage.save(name, source);
      return repository.insert({ ...media, name, kind: FILE_TYPES[type].kind, mimeType: FILE_TYPES[type].mimeType }, now());
    },
    /** Deletes those of the files that nothing shows any more. */
    release: (urls: string[]): Promise<void> => deleteFiles(repository.releaseUrls(urls, now())),
    /** Deletes uploads that were never used and files left behind. */
    sweep: async (): Promise<void> => {
      await deleteFiles(repository.releaseOlderThan(now() - UNUSED_MS, now()));
      await deleteFiles(repository.looseFiles(now() - LOOSE_FILE_MS));
    },
  };
  return store;
};
export type MediaStore = ReturnType<typeof createMediaStore>;
