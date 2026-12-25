import type { Database } from "bun:sqlite";
import type { MediaItem, MediaKind } from "rukun-contract";
import { MEDIA_COLUMNS, toMediaItem, type MediaRow } from "../../shared/media.ts";
import { VISIBLE_POST, VISIBLE_STORY } from "../../shared/visibility.ts";
import { packWaveform } from "../../shared/waveform.ts";

export const UPLOADS_URL = "/media/uploads/";

export interface NewMedia {
  ownerId: number;
  kind: MediaKind;
  /** File name in the uploads folder. */
  name: string;
  width: number;
  height: number;
  alt: string;
  posterId?: number | null;
  durationMs?: number | null;
  /** 0 to 1 per bar, for audio. */
  waveform?: readonly number[] | null;
  sizeBytes: number;
  /** Original name, kept only for files people download. */
  fileName?: string | null;
  mimeType: string;
}

/** Every place that can show a file, by id or by address. A new one has to be added here, or its files get deleted. */
const IS_USED = `(
  EXISTS (SELECT 1 FROM post_media x WHERE x.media_id = m.id)
  OR EXISTS (SELECT 1 FROM listing_media x WHERE x.media_id = m.id)
  OR EXISTS (SELECT 1 FROM messages x WHERE x.media_id = m.id)
  OR EXISTS (SELECT 1 FROM messages x WHERE x.media_url = m.url)
  OR EXISTS (SELECT 1 FROM stories x WHERE x.media_id = m.id)
  OR EXISTS (SELECT 1 FROM stories x WHERE x.media_url = m.url)
  OR EXISTS (SELECT 1 FROM media x WHERE x.poster_id = m.id)
  OR EXISTS (SELECT 1 FROM users x WHERE x.avatar_url = m.url)
  OR EXISTS (SELECT 1 FROM users x WHERE x.cover_url = m.url)
  OR EXISTS (SELECT 1 FROM groups x WHERE x.cover_url = m.url)
  OR EXISTS (SELECT 1 FROM events x WHERE x.cover_url = m.url)
)`;
/**
 * Whether the viewer may see something that shows this file, aliased as `item`. The same places as in IS_USED: an address
 * alone opens nothing, also not for someone who once had access.
 */
const IS_VISIBLE = `(
  item.owner_id = $viewer
  OR EXISTS (SELECT 1 FROM messages x JOIN conversation_members c ON c.conversation_id = x.conversation_id AND c.user_id = $viewer WHERE x.media_id = item.id)
  OR EXISTS (SELECT 1 FROM messages x JOIN conversation_members c ON c.conversation_id = x.conversation_id AND c.user_id = $viewer WHERE x.media_url = item.url)
  OR EXISTS (SELECT 1 FROM post_media x JOIN posts p ON p.id = x.post_id WHERE x.media_id = item.id AND ${VISIBLE_POST})
  OR EXISTS (SELECT 1 FROM listing_media x WHERE x.media_id = item.id)
  OR EXISTS (SELECT 1 FROM stories s WHERE s.media_id = item.id AND ${VISIBLE_STORY})
  OR EXISTS (SELECT 1 FROM stories s WHERE s.media_url = item.url AND ${VISIBLE_STORY})
  OR EXISTS (SELECT 1 FROM users x WHERE x.avatar_url = item.url)
  OR EXISTS (SELECT 1 FROM users x WHERE x.cover_url = item.url)
  OR EXISTS (SELECT 1 FROM groups x WHERE x.cover_url = item.url)
  OR EXISTS (SELECT 1 FROM events x WHERE x.cover_url = item.url)
)`;
/** Generated pictures have no file and are never touched. */
const REMOVABLE = `m.url LIKE '${UPLOADS_URL}%' AND NOT ${IS_USED}`;

export const createMediaRepository = (db: Database) => {
  const nameOf = (url: string): string => url.slice(UPLOADS_URL.length);

  /** Deletes these rows and returns their posters, which may have lost their last use. */
  const removeRows = (rows: { id: number; url: string; posterId: number | null }[], now: number): number[] => {
    const note = db.query("INSERT INTO loose_files (name, since) VALUES (?, ?) ON CONFLICT DO NOTHING");
    const remove = db.query("DELETE FROM media WHERE id = ?");
    for (const { id, url } of rows) {
      note.run(nameOf(url), now);
      remove.run(id);
    }
    return rows.flatMap((r) => r.posterId ?? []);
  };
  type Removable = Parameters<typeof removeRows>[0];
  const removeAll = (first: Removable, now: number): string[] => {
    const names: string[] = [];
    for (let rows = first; rows.length; ) {
      names.push(...rows.map((r) => nameOf(r.url)));
      const posters = removeRows(rows, now);
      rows = db.query<Removable[number], [string]>(`
        SELECT m.id, m.url, m.poster_id AS posterId FROM media m WHERE m.id IN (SELECT value FROM json_each(?)) AND ${REMOVABLE}
      `).all(JSON.stringify(posters));
    }
    return names;
  };

  return {
    /** Call before writing a file, so that one left behind by a crash can be found again. */
    expectFile: (name: string, now: number): void =>
      void db.query("INSERT INTO loose_files (name, since) VALUES (?, ?)").run(name, now),
    insert: db.transaction((media: NewMedia, createdAt: number): MediaItem => {
      const row = db.query<MediaRow, Record<string, string | number | Uint8Array | null>>(`
        INSERT INTO media AS m (owner_id, kind, url, width, height, alt, created_at, poster_id, duration_ms, size_bytes, file_name, mime_type, waveform)
        VALUES ($ownerId, $kind, $url, $width, $height, $alt, $createdAt, $posterId, $durationMs, $sizeBytes, $fileName, $mimeType, $waveform)
        RETURNING id
      `).get({
        ownerId: media.ownerId, kind: media.kind, url: UPLOADS_URL + media.name, width: media.width, height: media.height, alt: media.alt, createdAt,
        posterId: media.posterId ?? null, durationMs: media.durationMs ?? null, sizeBytes: media.sizeBytes, fileName: media.fileName ?? null,
        mimeType: media.mimeType, waveform: media.waveform ? packWaveform(media.waveform) : null,
      })!;
      db.query("DELETE FROM loose_files WHERE name = ?").run(media.name);
      return toMediaItem(db.query<MediaRow, [number]>(`SELECT ${MEDIA_COLUMNS} FROM media m WHERE m.id = ?`).get(row.id)!);
    }),

    /** null when the viewer may not see it. A poster can be seen by whoever can see its video. */
    findVisible: (name: string, viewerId: number, now: number): { fileName: string | null } | null =>
      db.query<{ fileName: string | null }, { url: string; viewer: number; now: number }>(`
        SELECT file.file_name AS fileName FROM media file
        WHERE file.url = $url AND EXISTS (SELECT 1 FROM media item WHERE (item.id = file.id OR item.poster_id = file.id) AND ${IS_VISIBLE})
      `).get({ url: UPLOADS_URL + name, viewer: viewerId, now }),
    storedBytes: (ownerId: number): number =>
      db.query<{ total: number }, [number]>("SELECT coalesce(sum(size_bytes), 0) AS total FROM media WHERE owner_id = ?").get(ownerId)!.total,

    /** Forgets those of the files that nothing uses any more, together with their posters. Returns the files to delete. */
    releaseUrls: db.transaction((urls: string[], now: number): string[] =>
      removeAll(db.query<Removable[number], [string]>(`
        SELECT m.id, m.url, m.poster_id AS posterId FROM media m WHERE m.url IN (SELECT value FROM json_each(?)) AND ${REMOVABLE}
      `).all(JSON.stringify(urls)), now)),
    releaseOlderThan: db.transaction((time: number, now: number): string[] =>
      removeAll(db.query<Removable[number], [number]>(`
        SELECT m.id, m.url, m.poster_id AS posterId FROM media m WHERE m.created_at < ? AND ${REMOVABLE}
      `).all(time), now)),

    looseFiles: (olderThan: number): string[] =>
      db.query<{ name: string }, [number]>("SELECT name FROM loose_files WHERE since < ?").all(olderThan).map((r) => r.name),
    forgetFile: (name: string): void => void db.query("DELETE FROM loose_files WHERE name = ?").run(name),
  };
};
export type MediaRepository = ReturnType<typeof createMediaRepository>;
