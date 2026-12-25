/** What the file is for. Decides which types and sizes are accepted. */
export type UploadPurpose = "post" | "message" | "listing" | "avatar" | "cover" | "story";

export interface NewUpload {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  purpose: UploadPurpose;
}
/** A large file sent in parts. Parts are sent in order; `receivedBytes` is the offset of the next one. */
export interface UploadSession {
  id: string;
  chunkBytes: number;
  receivedBytes: number;
  expiresAt: string;
}
export interface UploadCompletion {
  alt?: string;
  durationMs?: number | null;
  /** Video dimensions as measured by the browser. Pictures are measured by the server. */
  width?: number;
  height?: number;
  /** Id of an uploaded picture to show before a video plays. */
  posterMediaId?: number | null;
  /** Audio only: how loud each part is, at most 64 numbers from 0 to 1. */
  waveform?: number[];
}
