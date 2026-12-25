import type { ResumableSession, ResumableTransport } from "compose-typescript/files";
import { HttpError, type HttpClient } from "compose-typescript/network";
import type { MediaItem, NewUpload, UploadCompletion, UploadPurpose, UploadSession } from "rukun-contract";

/** One part is at most a few megabytes, so a phone on a slow connection still makes it in this time. */
const PART_TIMEOUT_MS = 120_000;

/** Sends large files to Rukun in parts, so a lost connection only costs the part that was on its way. */
export const createUploadTransport = (http: HttpClient, purpose: UploadPurpose, completion: UploadCompletion = {}): ResumableTransport<MediaItem> => {
  const path = (id: string) => `/api/uploads/${encodeURIComponent(id)}`;
  return {
    create: (file, signal) => {
      const upload: NewUpload = { fileName: file.name, mimeType: file.type, sizeBytes: file.size, purpose };
      return http.post<UploadSession>("/api/uploads", upload, { signal });
    },
    status: async (id, signal) => {
      try {
        return await http.get<UploadSession>(path(id), { signal });
      } catch (e) {
        if (e instanceof HttpError && (e.status === 404 || e.status === 410)) return null;
        throw e;
      }
    },
    send: (id, offset, part, { signal, onProgress }): Promise<ResumableSession> =>
      http.put<UploadSession>(path(id), part, {
        query: { offset }, signal, timeoutMillis: PART_TIMEOUT_MS, onUploadProgress: (sentBytes) => onProgress(sentBytes),
      }),
    complete: (id, signal) => http.post<MediaItem>(`${path(id)}/complete`, completion, { signal }),
    cancel: async (id) => void (await http.delete(path(id))),
  };
};
