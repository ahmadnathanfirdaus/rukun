import type { Database } from "bun:sqlite";
import type { PersonCard, Relationship } from "rukun-contract";
import { toUserSummary, type UserRow } from "../../shared/people.ts";

const AVATARS_PER_CARD = 3;

interface CardRow extends UserRow {
  requested_by: number | null;
  accepted_at: number | null;
}
interface MutualRow {
  person_id: number;
  avatar_url: string;
  total: number;
}

const relationshipOf = (row: CardRow, viewerId: number): Relationship => {
  if (row.id === viewerId) return "self";
  if (row.requested_by === null) return "none";
  if (row.accepted_at !== null) return "friends";
  return row.requested_by === viewerId ? "request_sent" : "request_received";
};

/** Builds cards for many people in two queries, in the given order. Unknown ids are left out. */
export const createCardLoader = (db: Database, now: () => number) => (ids: number[], viewerId: number): PersonCard[] => {
  const params = { ids: JSON.stringify(ids), viewer: viewerId };
  const rows = db.query<CardRow, typeof params>(`
    SELECT u.id, u.username, u.name, u.avatar_url, u.last_seen_at, f.requested_by, f.accepted_at
    FROM json_each($ids) wanted
    JOIN users u ON u.id = wanted.value
    LEFT JOIN friendships f ON f.user_a = min(u.id, $viewer) AND f.user_b = max(u.id, $viewer)
    ORDER BY wanted.key
  `).all(params);
  const mutuals = db.query<MutualRow, typeof params & { avatars: number }>(`
    WITH mine AS MATERIALIZED (SELECT friend_id AS id FROM friends WHERE user_id = $viewer),
    mutual AS (
      SELECT f.user_id AS person_id, f.friend_id,
             count(*) OVER (PARTITION BY f.user_id) AS total,
             row_number() OVER (PARTITION BY f.user_id ORDER BY f.friend_id) AS position
      FROM friends f
      WHERE f.user_id IN (SELECT value FROM json_each($ids)) AND f.user_id <> $viewer AND f.friend_id IN (SELECT id FROM mine)
    )
    SELECT m.person_id, u.avatar_url, m.total FROM mutual m JOIN users u ON u.id = m.friend_id
    WHERE m.position <= $avatars ORDER BY m.person_id, m.position
  `).all({ ...params, avatars: AVATARS_PER_CARD });

  const mutualsOf = Map.groupBy(mutuals, (m) => m.person_id);
  return rows.map((row) => {
    const shared = mutualsOf.get(row.id) ?? [];
    return {
      ...toUserSummary(row, now()),
      relationship: relationshipOf(row, viewerId),
      mutualFriendCount: shared[0]?.total ?? 0,
      mutualAvatars: shared.map((m) => m.avatar_url),
    };
  });
};
export type LoadCards = ReturnType<typeof createCardLoader>;
