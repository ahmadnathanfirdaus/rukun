import { mkdir, rename, rm, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { isFileType, type FileType } from "./content/file-types.ts";

/** Exactly the names made by `newName`; anything else, such as "../", never reaches the disk. */
const FILE_NAME = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.([a-z0-9]+)$/;

export interface StoredFile {
  path: string;
  type: FileType;
  size: number;
  modifiedAt: Date;
}

/** Finished files. Each has a random name and never changes. */
export const createMediaStorage = (folder: string) => {
  const typeOf = (name: string): FileType | null => {
    const ending = FILE_NAME.exec(name)?.[1] ?? "";
    return isFileType(ending) ? ending : null;
  };
  return {
    newName: (type: FileType): string => `${crypto.randomUUID()}.${type}`,
    save: async (name: string, bytes: Uint8Array): Promise<void> => {
      await mkdir(folder, { recursive: true });
      await writeFile(join(folder, name), bytes, { flag: "wx" });
    },
    /** Takes over a file from the same disk. */
    adopt: (name: string, path: string): Promise<void> => rename(path, join(folder, name)),
    find: async (name: string): Promise<StoredFile | null> => {
      const type = typeOf(name);
      if (!type) return null;
      const path = join(folder, name);
      const info = await stat(path).catch(() => null);
      return info?.isFile() ? { path, type, size: info.size, modifiedAt: info.mtime } : null;
    },
    remove: async (name: string): Promise<void> => {
      if (typeOf(name)) await rm(join(folder, name), { force: true });
    },
  };
};
export type MediaStorage = ReturnType<typeof createMediaStorage>;
