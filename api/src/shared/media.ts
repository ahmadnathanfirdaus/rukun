import type { Database } from "bun:sqlite";
import type { MediaItem, MediaKind } from "rukun-contract";
import { unpackWaveform } from "./waveform.ts";

export interface MediaRow {
  id: number;
  kind: MediaKind;
  url: string;
  width: number;
  height: number;
  alt: string;
  posterUrl: string | null;
  durationMs: number | null;
  sizeBytes: number | null;
  fileName: string | null;
  mimeType: string | null;
  waveform: Uint8Array | null;
}
/** Columns of a MediaRow, for a table `media` aliased as `m`. */
export const MEDIA_COLUMNS = `m.id, m.kind, m.url, m.width, m.height, m.alt,
  (SELECT poster.url FROM media poster WHERE poster.id = m.poster_id) AS posterUrl,
  m.duration_ms AS durationMs, m.size_bytes AS sizeBytes, m.file_name AS fileName, m.mime_type AS mimeType, m.waveform`;

/** Leaves out what is not known, which keeps long feeds small. */
export const toMediaItem = ({ id, kind, url, width, height, alt, posterUrl, durationMs, sizeBytes, fileName, mimeType, waveform }: MediaRow): MediaItem => ({
  id, kind, url, width, height, alt,
  ...(posterUrl !== null && { posterUrl }),
  ...(durationMs !== null && { durationMs }),
  ...(sizeBytes !== null && { sizeBytes }),
  ...(fileName !== null && { fileName }),
  ...(mimeType !== null && { mimeType }),
  ...(waveform !== null && { waveform: unpackWaveform(waveform) }),
});

/** Loads many files in one query, keyed by id. */
export const loadMedia = (db: Database, ids: Iterable<number>): Map<number, MediaItem> => {
  const wanted = [...new Set(ids)];
  if (!wanted.length) return new Map();
  const rows = db.query<MediaRow, [string]>(`SELECT ${MEDIA_COLUMNS} FROM media m WHERE m.id IN (SELECT value FROM json_each(?))`).all(JSON.stringify(wanted));
  return new Map(rows.map((r) => [r.id, toMediaItem(r)]));
};

/** null when the file belongs to someone else or is of another kind. */
export const findOwnMedia = (db: Database, ownerId: number, id: number, kinds: readonly MediaKind[]): MediaItem | null => {
  const row = db.query<MediaRow, [number, number]>(`SELECT ${MEDIA_COLUMNS} FROM media m WHERE m.id = ? AND m.owner_id = ?`).get(id, ownerId);
  return row && kinds.includes(row.kind) ? toMediaItem(row) : null;
};
