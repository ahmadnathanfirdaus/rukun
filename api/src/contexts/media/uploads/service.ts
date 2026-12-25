import type { Database } from "bun:sqlite";
import type { MediaItem, UploadSession } from "rukun-contract";
import type { UploadLimits } from "../../../config.ts";
import { Conflict, NotFound, TooManyRequests, ValidationFailed } from "../../../shared/http/errors.ts";
import { findOwnMedia } from "../../../shared/media.ts";
import { createReader } from "../../../shared/validation.ts";
import { isWaveform, MAX_WAVEFORM_BARS } from "../../../shared/waveform.ts";
import { FILE_TYPES, baseMimeType, fitsAnnounced } from "../content/file-types.ts";
import { inspectContent, type Content } from "../content/inspect.ts";
import { safeFileName } from "../file-names.ts";
import { readPicture } from "../pictures.ts";
import { MAX_ALT } from "../service.ts";
import type { MediaStore } from "../store.ts";
import type { PartialFiles } from "./partial-files.ts";
import { PURPOSE_NAMES, PURPOSES, announcedKind, isActiveType } from "./purposes.ts";
import type { SessionRow, UploadRepository } from "./repository.ts";

const LIFETIME_MS = 24 * 60 * 60 * 1000;
const MAX_DURATION_MS = 24 * 60 * 60 * 1000;
const MAX_VIDEO_SIDE = 16_384;

interface Dependencies {
  db: Database;
  repository: UploadRepository;
  files: PartialFiles;
  store: MediaStore;
  limits: UploadLimits;
  now: () => number;
}
/** What the browser says about the file. */
interface Hints {
  alt: string;
  durationMs: number | null;
  width: number | null;
  height: number | null;
  posterId: number | null;
  waveform: number[] | null;
}

export const createUploadService = ({ db, repository, files, store, limits, now }: Dependencies) => {
  /**
   * Sessions a request is writing to or completing right now. The server is a single process, so this is enough
   * to keep a second request for the same session out.
   */
  const busy = new Set<string>();
  /** Someone whose connection broke may ask to complete again while the first request is still checking the file. */
  const completing = new Map<string, Promise<MediaItem>>();

  const toSession = (row: SessionRow): UploadSession => ({
    id: row.id, chunkBytes: limits.chunkBytes, receivedBytes: row.receivedBytes, expiresAt: new Date(row.expiresAt).toISOString(),
  });
  const requireSession = (viewerId: number, id: string): SessionRow => {
    const row = repository.find(id, viewerId, now());
    if (!row) throw new NotFound();
    return row;
  };
  /** Nothing is awaited between looking and marking, so two requests cannot both get in. */
  const alone = async <T>(row: SessionRow, work: () => Promise<T>): Promise<T> => {
    if (busy.has(row.id)) throw new Conflict(toSession(row));
    busy.add(row.id);
    try {
      return await work();
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      // Someone emptied the folder. The upload has to start over.
      repository.remove(row.id);
      throw new NotFound();
    } finally {
      busy.delete(row.id);
    }
  };
  const discard = async (id: string): Promise<void> => {
    await files.remove(id);
    repository.remove(id);
  };

  const readHints = (viewerId: number, body: Record<string, unknown>): Hints => {
    const reader = createReader(body);
    /** 0 means that the browser could not tell. */
    const number = (field: string, max: number): number | null => {
      const value = body[field];
      if (value == null || value === 0) return null;
      if (typeof value === "number" && value > 0 && value <= max) return Math.max(1, Math.round(value));
      reader.fail(field, "invalid");
      return null;
    };
    const waveform = (): number[] | null => {
      const value = body.waveform;
      if (value == null || (Array.isArray(value) && !value.length)) return null;
      if (!isWaveform(value)) reader.fail("waveform", "invalid");
      else if (value.length > MAX_WAVEFORM_BARS) reader.fail("waveform", "too_long");
      else return value;
      return null;
    };
    const hints: Hints = {
      alt: reader.text("alt", { max: MAX_ALT, optional: true }),
      durationMs: number("durationMs", MAX_DURATION_MS),
      width: number("width", MAX_VIDEO_SIDE),
      height: number("height", MAX_VIDEO_SIDE),
      posterId: reader.id("posterMediaId"),
      waveform: waveform(),
    };
    if (hints.posterId !== null && !findOwnMedia(db, viewerId, hints.posterId, ["image"])) reader.fail("posterMediaId", "invalid");
    reader.done();
    return hints;
  };

  /** Stops with 422 when the content is not what it was announced as, or does not belong here. */
  const check = (row: SessionRow, content: Content | null): Content => {
    if (!content || !fitsAnnounced(row.mimeType, content.type)) throw new ValidationFailed({ file: "invalid" });
    const { kind } = FILE_TYPES[content.type];
    if (!PURPOSES[row.purpose].includes(kind)) throw new ValidationFailed({ file: "invalid" });
    if (row.sizeBytes > limits.maxBytes[kind]) throw new ValidationFailed({ file: "too_long" });
    return content;
  };

  const savePicture = (row: SessionRow, bytes: Uint8Array, alt: string): Promise<MediaItem> => {
    const picture = readPicture(bytes);
    if (!picture) throw new ValidationFailed({ file: "invalid" });
    const { type, width, height } = picture;
    return store.add(type, picture.bytes, { ownerId: row.userId, alt, width, height, sizeBytes: picture.bytes.length });
  };
  const saveRecording = (row: SessionRow, content: Content, hints: Hints): Promise<MediaItem> => {
    const { kind } = FILE_TYPES[content.type];
    const isVideo = kind === "video";
    // The browser measured what it shows, which also covers rotations and pixel shapes the container only hints at.
    const size = hints.width !== null && hints.height !== null ? hints : content;
    if (isVideo && !(size.width && size.height)) throw new ValidationFailed({ width: "required" });
    return store.add(content.type, files.pathOf(row.id), {
      ownerId: row.userId, alt: hints.alt, sizeBytes: row.sizeBytes,
      width: (isVideo && size.width) || 0,
      height: (isVideo && size.height) || 0,
      posterId: isVideo ? hints.posterId : null,
      durationMs: kind === "file" ? null : content.durationMs ?? hints.durationMs,
      waveform: kind === "audio" ? hints.waveform : null,
      fileName: isVideo ? null : safeFileName(row.fileName, content.type),
    });
  };
  const save = async (row: SessionRow, hints: Hints): Promise<MediaItem> => {
    const { content, picture } = await files.use(row.id, async (file) => {
      if (file.size !== row.sizeBytes) throw new ValidationFailed({ file: "invalid" });
      const content = check(row, await inspectContent(file));
      const isPicture = FILE_TYPES[content.type].kind === "image";
      return { content, picture: isPicture ? await file.read(0, file.size) : null };
    });
    return picture ? savePicture(row, picture, hints.alt) : saveRecording(row, content, hints);
  };

  return {
    start: async (viewerId: number, body: Record<string, unknown>): Promise<UploadSession> => {
      const reader = createReader(body);
      const fileName = reader.text("fileName", { max: 255 });
      const mimeType = baseMimeType(reader.text("mimeType", { max: 200, optional: true }));
      const purpose = reader.oneOf("purpose", PURPOSE_NAMES);
      const sizeBytes = body.sizeBytes as number;
      if (sizeBytes == null) reader.fail("sizeBytes", "required");
      else if (!Number.isSafeInteger(sizeBytes) || sizeBytes <= 0) reader.fail("sizeBytes", "invalid");
      reader.done();

      const kinds = PURPOSES[purpose];
      const kind = announcedKind(mimeType);
      if (isActiveType(mimeType) || (kind && !kinds.includes(kind))) throw new ValidationFailed({ mimeType: "invalid" });
      const largest = kind ? limits.maxBytes[kind] : Math.max(...kinds.map((k) => limits.maxBytes[k]));
      if (sizeBytes > largest) throw new ValidationFailed({ sizeBytes: "too_long" });

      const open = repository.open(viewerId, now());
      if (open.count && (open.count >= limits.openSessions || open.bytes + sizeBytes > limits.openBytes)) {
        throw new TooManyRequests(Math.max(1, Math.ceil((open.nextExpiry - now()) / 1000)));
      }
      store.requireRoom(viewerId, open.bytes + sizeBytes);

      const id = crypto.randomUUID();
      repository.insert({ id, userId: viewerId, purpose, fileName, mimeType, sizeBytes, expiresAt: now() + LIFETIME_MS });
      await files.create(id);
      return toSession(requireSession(viewerId, id));
    },
    /** A completed upload stays visible with all its bytes, so the browser knows that only the answer got lost. */
    find: (viewerId: number, id: string): UploadSession => toSession(requireSession(viewerId, id)),

    append: async (viewerId: number, id: string, offsetText: string | null, request: Request): Promise<UploadSession> => {
      const row = requireSession(viewerId, id);
      if (!/^\d{1,15}$/.test(offsetText ?? "")) throw new ValidationFailed({ offset: offsetText ? "invalid" : "required" });
      const offset = Number(offsetText);
      if (offset !== row.receivedBytes || row.mediaId !== null) throw new Conflict(toSession(row));
      const limit = Math.min(limits.chunkBytes, row.sizeBytes - offset);
      if (Number(request.headers.get("Content-Length")) > limit) throw new ValidationFailed({ body: "too_long" });
      const { body } = request;
      if (!body) throw new ValidationFailed({ body: "required" });

      return alone(row, async () => {
        const bytes = await files.append(id, offset, body, limit);
        // The position stays where it was, so whatever was written gets overwritten by the next attempt.
        if (bytes === "too_long") throw new ValidationFailed({ body: "too_long" });
        if (!bytes) throw new ValidationFailed({ body: "required" });
        if (!repository.advance(id, offset, offset + bytes)) {
          await files.remove(id); // cancelled meanwhile
          throw new NotFound();
        }
        return toSession(requireSession(viewerId, id));
      });
    },

    /** Repeating it returns the same file, for when the first answer got lost. */
    complete: async (viewerId: number, id: string, body: Record<string, unknown>): Promise<MediaItem> => {
      const row = requireSession(viewerId, id);
      if (row.mediaId !== null) return repository.media(row.mediaId)!;
      const running = completing.get(id);
      if (running) return running;
      if (row.receivedBytes !== row.sizeBytes) throw new Conflict(toSession(row));
      const hints = readHints(viewerId, body);
      const work = alone(row, async () => {
        try {
          const item = await save(row, hints);
          repository.finish(id, item.id);
          await files.remove(id); // Pictures are saved as a cleaned copy.
          return item;
        } catch (error) {
          // Sending the same bytes again would not help, unless only a measurement was missing.
          if (error instanceof ValidationFailed && error.fields.file) await discard(id);
          throw error;
        }
      }).finally(() => completing.delete(id));
      completing.set(id, work);
      return work;
    },

    cancel: async (viewerId: number, id: string): Promise<void> => {
      requireSession(viewerId, id);
      repository.remove(id);
      // A request that is still writing notices that the session is gone and deletes the file itself.
      if (!busy.has(id)) await files.remove(id);
    },

    /** Deletes sessions that ran out of time, with what had arrived. */
    sweep: async (): Promise<void> => {
      for (const id of repository.expired(now())) if (!busy.has(id)) await discard(id);
    },
  };
};
export type UploadService = ReturnType<typeof createUploadService>;
