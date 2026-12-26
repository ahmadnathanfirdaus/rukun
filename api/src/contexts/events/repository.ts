import type { Database } from "bun:sqlite";
import type { EventResponse } from "rukun-contract";
import type { Cursor } from "../../shared/http/cursor.ts";

export interface EventRow {
  id: number;
  hostId: number;
  title: string;
  description: string;
  coverUrl: string;
  place: string;
  startsAt: number;
  /** When it counts as over. */
  endsAt: number;
  isOpenEnded: number;
  cancelledAt: number | null;
  goingCount: number;
  interestedCount: number;
  myResponse: EventResponse;
  myGuests: number;
}
export type NewEventRow = Omit<EventRow, "id" | "cancelledAt" | "goingCount" | "interestedCount" | "myResponse" | "myGuests">;

const SELECT = `
  SELECT e.id, e.host_id AS hostId, e.title, e.description, e.cover_url AS coverUrl, e.place, e.starts_at AS startsAt, e.ends_at AS endsAt,
    e.is_open_ended AS isOpenEnded, e.cancelled_at AS cancelledAt,
    (SELECT count(*) + coalesce(sum(x.guests), 0) FROM event_responses x WHERE x.event_id = e.id AND x.response = 'going') AS goingCount,
    (SELECT count(*) FROM event_responses x WHERE x.event_id = e.id AND x.response = 'interested') AS interestedCount,
    mine.response AS myResponse, coalesce(mine.guests, 0) AS myGuests
  FROM events e LEFT JOIN event_responses mine ON mine.event_id = e.id AND mine.user_id = $viewer`;
const LATEST_FIRST = "(e.starts_at, e.id) < ($at, $id) ORDER BY e.starts_at DESC, e.id DESC LIMIT $limit";
const fromLatest = (cursor: Cursor | null) => ({ at: cursor?.at ?? Number.MAX_SAFE_INTEGER, id: cursor?.id ?? 0 });

export const createEventRepository = (db: Database) => ({
  find: (viewer: number, id: number): EventRow | null =>
    db.query<EventRow, Record<string, number>>(`${SELECT} WHERE e.id = $id`).get({ viewer, id }),
  /** Not over yet, the nearest first. */
  upcoming: (viewer: number, now: number, cursor: Cursor | null, limit: number): EventRow[] =>
    db.query<EventRow, Record<string, number>>(`
      ${SELECT} WHERE e.ends_at >= $now AND (e.starts_at, e.id) > ($at, $id) ORDER BY e.starts_at, e.id LIMIT $limit
    `).all({ viewer, now, limit, at: cursor?.at ?? 0, id: cursor?.id ?? 0 }),
  past: (viewer: number, now: number, cursor: Cursor | null, limit: number): EventRow[] =>
    db.query<EventRow, Record<string, number>>(`${SELECT} WHERE e.ends_at < $now AND ${LATEST_FIRST}`)
      .all({ viewer, now, limit, ...fromLatest(cursor) }),
  /** Hosted or answered by the viewer, past ones included. */
  mine: (viewer: number, cursor: Cursor | null, limit: number): EventRow[] =>
    db.query<EventRow, Record<string, number>>(`${SELECT} WHERE (e.host_id = $viewer OR mine.response IS NOT NULL) AND ${LATEST_FIRST}`)
      .all({ viewer, limit, ...fromLatest(cursor) }),
  /** Everything that starts in this time, the earliest first. */
  between: (viewer: number, from: number, to: number, limit: number): EventRow[] =>
    db.query<EventRow, Record<string, number>>(`${SELECT} WHERE e.starts_at >= $from AND e.starts_at < $to ORDER BY e.starts_at, e.id LIMIT $limit`)
      .all({ viewer, from, to, limit }),
  friendsGoing: (viewer: number, id: number, limit: number): number[] =>
    db.query<{ id: number }, [number, number, number]>(`
      SELECT r.user_id AS id FROM friends f JOIN event_responses r ON r.user_id = f.friend_id
      WHERE f.user_id = ? AND r.event_id = ? AND r.response = 'going' ORDER BY r.user_id LIMIT ?
    `).all(viewer, id, limit).map((r) => r.id),

  create: (event: NewEventRow): number =>
    db.query<{ id: number }, Record<string, string | number>>(`
      INSERT INTO events (host_id, title, description, cover_url, place, starts_at, ends_at, is_open_ended)
      VALUES ($hostId, $title, $description, $coverUrl, $place, $startsAt, $endsAt, $isOpenEnded) RETURNING id
    `).get({ ...event })!.id,
  respond: (viewer: number, id: number, response: EventResponse, guests = 0): void => {
    if (!response) return void db.query("DELETE FROM event_responses WHERE event_id = ? AND user_id = ?").run(id, viewer);
    db.query(`
      INSERT INTO event_responses (event_id, user_id, response, guests) VALUES (?, ?, ?, ?)
      ON CONFLICT DO UPDATE SET response = excluded.response, guests = excluded.guests
    `).run(id, viewer, response, guests);
  },
  cancel: (id: number, now: number): void => {
    db.query("UPDATE events SET cancelled_at = ? WHERE id = ?").run(now, id);
  },
  /** Everyone who said they are going or interested. */
  answeredBy: (id: number): number[] =>
    db.query<{ id: number }, [number]>("SELECT user_id AS id FROM event_responses WHERE event_id = ?").all(id).map((r) => r.id),
});
export type EventRepository = ReturnType<typeof createEventRepository>;
