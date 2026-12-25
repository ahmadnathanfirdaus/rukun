import { mkdir, open, rm } from "node:fs/promises";
import { join } from "node:path";
import { createFileSource, type FileSource } from "../content/file-source.ts";

/** Names come from the database, never from a request. */
const SESSION_ID = /^[0-9a-f-]{36}$/;

/** A number of bytes also when the connection broke halfway, because what did arrive can still be used. */
export type AppendResult = number | "too_long";

/** Files that are still arriving, one per upload session. */
export const createPartialFiles = (folder: string) => {
  const pathOf = (id: string): string => {
    if (!SESSION_ID.test(id)) throw new Error(`Invalid name for a temporary file: ${id}`);
    return join(folder, id);
  };

  return {
    pathOf,
    create: async (id: string): Promise<void> => {
      await mkdir(folder, { recursive: true });
      await (await open(pathOf(id), "wx")).close();
    },
    /** Writes the parts of the body as they come in, at a fixed position. Stops as soon as there is more than `limit`. */
    append: async (id: string, offset: number, body: ReadableStream<Uint8Array>, limit: number): Promise<AppendResult> => {
      const file = await open(pathOf(id), "r+");
      const reader = body.getReader();
      let bytes = 0;
      try {
        for (;;) {
          // Fails when the connection breaks. Bun also ends connections that fall silent, so this cannot wait forever.
          const next = await reader.read().catch(() => null);
          if (!next || next.done) break;
          if (bytes + next.value.length > limit) {
            await reader.cancel().catch(() => {});
            return "too_long";
          }
          for (let done = 0; done < next.value.length; ) {
            const { bytesWritten } = await file.write(next.value, done, next.value.length - done, offset + bytes);
            done += bytesWritten;
            bytes += bytesWritten;
          }
        }
        // The database must not remember bytes that a power cut could still lose.
        await file.datasync();
        return bytes;
      } finally {
        await file.close();
      }
    },
    /** Opens a complete file for checking. */
    use: async <T>(id: string, work: (file: FileSource) => Promise<T>): Promise<T> => {
      const file = await open(pathOf(id), "r+");
      try {
        return await work(createFileSource(file, (await file.stat()).size));
      } finally {
        await file.close();
      }
    },
    remove: (id: string): Promise<void> => rm(pathOf(id), { force: true }),
  };
};
export type PartialFiles = ReturnType<typeof createPartialFiles>;
