import type { Database } from "bun:sqlite";
import type { Interest, PhotoMonth, ProfileUpdate } from "rukun-contract";
import type { Cursor } from "../../shared/http/cursor.ts";
import type { UserRow } from "../../shared/people.ts";
import { VISIBLE_POST } from "../../shared/visibility.ts";

export interface AccountRow extends UserRow {
  email: string;
  password_hash: string;
  cover_url: string;
}
export interface ProfileRow {
  id: number;
  cover_url: string;
  bio: string;
  work: string | null;
  education: string | null;
  city: string | null;
  hometown: string | null;
  birthday: string | null;
  created_at: number;
  friend_count: number;
}
export interface PhotoRow {
  id: number;
  post_id: number;
  url: string;
  alt: string;
  created_at: number;
  /** Places the photos of one post next to each other, in their own order, when sorted descending. */
  rank: number;
}
export interface AccountToCreate {
  username: string;
  email: string;
  passwordHash: string;
  name: string;
  birthday: string;
  city: string | null;
  interests: readonly Interest[];
  createdAt: number;
}

type ProfileColumn = Exclude<keyof ProfileUpdate, "interests">;
const PROFILE_COLUMNS: Record<ProfileColumn, string> = {
  name: "name", bio: "bio", work: "work", education: "education", city: "city", hometown: "hometown",
  avatarUrl: "avatar_url", coverUrl: "cover_url",
};
/** Months follow the clock of western Indonesia, so everybody sees the same ones. */
const MONTH = "strftime('%Y-%m', p.created_at / 1000 + 7 * 3600, 'unixepoch')";
const ACCOUNT = "SELECT id, username, name, avatar_url, last_seen_at, email, password_hash, cover_url FROM users";

export const createAccountRepository = (db: Database) => {
  const setInterests = (id: number, interests: readonly Interest[]): void => {
    db.query("DELETE FROM user_interests WHERE user_id = ?").run(id);
    db.query("INSERT INTO user_interests (user_id, interest) SELECT ?, value FROM json_each(?)").run(id, JSON.stringify(interests));
  };
  return {
    find: (id: number): AccountRow | null => db.query<AccountRow, [number]>(`${ACCOUNT} WHERE id = ?`).get(id),
    findByEmail: (email: string): AccountRow | null => db.query<AccountRow, [string]>(`${ACCOUNT} WHERE email = ?`).get(email),
    idOf: (username: string): number | null =>
      db.query<{ id: number }, [string]>("SELECT id FROM users WHERE username = ?").get(username)?.id ?? null,
    /** Usernames equal to `base` or starting with "base.". `base` holds only letters, digits, and dots. */
    usernamesLike: (base: string): Set<string> =>
      new Set(
        db.query<{ username: string }, [string, string]>("SELECT username FROM users WHERE username = ? OR username LIKE ? || '.%'")
          .all(base, base).map((r) => r.username),
      ),

    /** The generated pictures are drawn from the new id. */
    create: db.transaction(({ interests, ...account }: AccountToCreate): number => {
      const { id } = db.query<{ id: number }, []>("SELECT coalesce(max(id), 0) + 1 AS id FROM users").get()!;
      db.query(`
        INSERT INTO users (id, username, email, password_hash, name, avatar_url, cover_url, birthday, city, created_at)
        VALUES ($id, $username, $email, $passwordHash, $name, $avatarUrl, $coverUrl, $birthday, $city, $createdAt)
      `).run({ ...account, id, avatarUrl: `/media/generated/avatar/${id}.svg`, coverUrl: `/media/generated/cover/${id}.svg` });
      setInterests(id, interests);
      return id;
    }),
    setPassword: (id: number, passwordHash: string): void =>
      void db.query("UPDATE users SET password_hash = ? WHERE id = ?").run(passwordHash, id),

    profile: (id: number): ProfileRow | null =>
      db.query<ProfileRow, [number]>(`
        SELECT id, cover_url, bio, work, education, city, hometown, birthday, created_at,
               (SELECT count(*) FROM friends WHERE user_id = users.id) AS friend_count
        FROM users WHERE id = ?
      `).get(id),
    interests: (id: number): Interest[] =>
      db.query<{ interest: Interest }, [number]>("SELECT interest FROM user_interests WHERE user_id = ? ORDER BY interest").all(id).map((r) => r.interest),
    updateProfile: db.transaction((id: number, { interests, ...update }: ProfileUpdate): void => {
      if (interests) setInterests(id, interests);
      const fields = Object.keys(update) as ProfileColumn[];
      if (!fields.length) return;
      const assignments = fields.map((f) => `${PROFILE_COLUMNS[f]} = $${f}`).join(", ");
      db.query(`UPDATE users SET ${assignments} WHERE id = $id`).run({ ...update, id });
    }),

    /** Whether this is the address of a picture this person uploaded. */
    isOwnPicture: (ownerId: number, url: string): boolean =>
      db.query("SELECT 1 FROM media WHERE url = ? AND owner_id = ? AND kind = 'image'").get(url, ownerId) !== null,

    /** `month` is "2026-12"; null for all of them. */
    photos: (authorId: number, viewerId: number, month: string | null, cursor: Cursor | null, limit: number): PhotoRow[] =>
      db.query<PhotoRow, Record<string, number | string | null>>(`
        SELECT m.id, p.id AS post_id, m.url, m.alt, p.created_at, p.id * 1000 + 999 - pm.position AS rank
        FROM posts p JOIN post_media pm ON pm.post_id = p.id JOIN media m ON m.id = pm.media_id
        WHERE p.author_id = $author AND m.kind = 'image' AND ${VISIBLE_POST} AND ($month IS NULL OR ${MONTH} = $month)
          AND ($at IS NULL OR (p.created_at, p.id * 1000 + 999 - pm.position) < ($at, $rank))
        ORDER BY p.created_at DESC, rank DESC LIMIT $limit
      `).all({ author: authorId, viewer: viewerId, month, at: cursor?.at ?? null, rank: cursor?.id ?? null, limit }),
    /** The newest month first. */
    photoMonths: (authorId: number, viewerId: number): PhotoMonth[] =>
      db.query<PhotoMonth, Record<string, number>>(`
        SELECT ${MONTH} AS month, count(*) AS count
        FROM posts p JOIN post_media pm ON pm.post_id = p.id JOIN media m ON m.id = pm.media_id
        WHERE p.author_id = $author AND m.kind = 'image' AND ${VISIBLE_POST}
        GROUP BY month ORDER BY month DESC
      `).all({ author: authorId, viewer: viewerId }),
  };
};
export type AccountRepository = ReturnType<typeof createAccountRepository>;
