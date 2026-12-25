import type { Database } from "bun:sqlite";
import type { MediaItem, UploadPurpose } from "rukun-contract";
import { loadMedia } from "../../../shared/media.ts";

export interface SessionRow {
  id: string;
  userId: number;
  purpose: UploadPurpose;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  receivedBytes: number;
  /** Set once the upload is complete. */
  mediaId: number | null;
  expiresAt: number;
}
const SELECT = `
  SELECT id, user_id AS userId, purpose, file_name AS fileName, mime_type AS mimeType, size_bytes AS sizeBytes,
    received_bytes AS receivedBytes, media_id AS mediaId, expires_at AS expiresAt
  FROM upload_sessions`;

export const createUploadRepository = (db: Database) => ({
  insert: (row: Omit<SessionRow, "receivedBytes" | "mediaId">): void =>
    void db.query(`
      INSERT INTO upload_sessions (id, user_id, purpose, file_name, mime_type, size_bytes, expires_at)
      VALUES ($id, $userId, $purpose, $fileName, $mimeType, $sizeBytes, $expiresAt)
    `).run({ ...row }),
  find: (id: string, userId: number, now: number): SessionRow | null =>
    db.query<SessionRow, [string, number, number]>(`${SELECT} WHERE id = ? AND user_id = ? AND expires_at > ?`).get(id, userId, now),
  /** Unfinished uploads of one person. */
  open: (userId: number, now: number): { count: number; bytes: number; nextExpiry: number } =>
    db.query<{ count: number; bytes: number; nextExpiry: number }, [number, number]>(`
      SELECT count(*) AS count, coalesce(sum(size_bytes), 0) AS bytes, coalesce(min(expires_at), 0) AS nextExpiry
      FROM upload_sessions WHERE user_id = ? AND media_id IS NULL AND expires_at > ?
    `).get(userId, now)!,
  /** Returns false when the session is gone or has moved on meanwhile. */
  advance: (id: string, from: number, to: number): boolean =>
    db.query("UPDATE upload_sessions SET received_bytes = ? WHERE id = ? AND received_bytes = ? AND media_id IS NULL").run(to, id, from).changes > 0,
  finish: (id: string, mediaId: number): void =>
    void db.query("UPDATE upload_sessions SET media_id = ? WHERE id = ?").run(mediaId, id),
  remove: (id: string): void => void db.query("DELETE FROM upload_sessions WHERE id = ?").run(id),
  expired: (now: number): string[] =>
    db.query<{ id: string }, [number]>("SELECT id FROM upload_sessions WHERE expires_at <= ?").all(now).map((r) => r.id),
  media: (id: number): MediaItem | undefined => loadMedia(db, [id]).get(id),
});
export type UploadRepository = ReturnType<typeof createUploadRepository>;
