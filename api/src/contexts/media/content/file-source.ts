import type { FileHandle } from "node:fs/promises";

const WINDOW_BYTES = 64 * 1024;

/** Random access to an uploaded file without loading all of it. */
export interface FileSource {
  readonly size: number;
  /** Shorter than asked at the end of the file. */
  read(offset: number, length: number): Promise<Buffer>;
  write(offset: number, bytes: Uint8Array): Promise<void>;
  /** Overwrites a range with zeros. */
  erase(offset: number, length: number): Promise<void>;
}

/** Small reads come from a window around the last one, because containers are walked in steps of a few bytes. */
export const createFileSource = (handle: FileHandle, size: number): FileSource => {
  let window: Buffer = Buffer.alloc(0);
  let windowStart = 0;

  const readAt = async (offset: number, length: number): Promise<Buffer> => {
    const buffer = Buffer.alloc(Math.max(0, Math.min(length, size - offset)));
    let filled = 0;
    while (filled < buffer.length) {
      const { bytesRead } = await handle.read(buffer, filled, buffer.length - filled, offset + filled);
      if (!bytesRead) break;
      filled += bytesRead;
    }
    return buffer.subarray(0, filled);
  };
  const write = async (offset: number, bytes: Uint8Array): Promise<void> => {
    window = Buffer.alloc(0);
    for (let done = 0; done < bytes.length; ) {
      done += (await handle.write(bytes, done, bytes.length - done, offset + done)).bytesWritten;
    }
  };

  return {
    size, write,
    read: async (offset, length) => {
      if (length > WINDOW_BYTES) return readAt(offset, length);
      if (offset < windowStart || offset + length > windowStart + window.length) {
        window = await readAt(offset, WINDOW_BYTES);
        windowStart = offset;
      }
      return window.subarray(offset - windowStart, offset - windowStart + length);
    },
    erase: async (offset, length) => {
      const zeros = Buffer.alloc(Math.min(length, WINDOW_BYTES * 4));
      for (let done = 0; done < length; done += zeros.length) await write(offset + done, zeros.subarray(0, length - done));
    },
  };
};
