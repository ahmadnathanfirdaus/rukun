import type { Database } from "bun:sqlite";
import type { ProfileUpdate } from "rukun-contract";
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
  createdAt: number;
}

const PROFILE_COLUMNS: Record<keyof ProfileUpdate, string> = {
  name: "name", bio: "bio", work: "work", education: "education", city: "city", hometown: "hometown",
  avatarUrl: "avatar_url", coverUrl: "cover_url",
};
const ACCOUNT = "SELECT id, username, name, avatar_url, last_seen_at, email, password_hash, cover_url FROM users";

export const createAccountRepository = (db: Database) => ({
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
  create: db.transaction((account: AccountToCreate): number => {
    const { id } = db.query<{ id: number }, []>("SELECT coalesce(max(id), 0) + 1 AS id FROM users").get()!;
    db.query(`
      INSERT INTO users (id, username, email, password_hash, name, avatar_url, cover_url, birthday, created_at)
      VALUES ($id, $username, $email, $passwordHash, $name, $avatarUrl, $coverUrl, $birthday, $createdAt)
    `).run({ ...account, id, avatarUrl: `/media/generated/avatar/${id}.svg`, coverUrl: `/media/generated/cover/${id}.svg` });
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
  updateProfile: (id: number, update: ProfileUpdate): void => {
    const fields = Object.keys(update) as (keyof ProfileUpdate)[];
    if (!fields.length) return;
    const assignments = fields.map((f) => `${PROFILE_COLUMNS[f]} = $${f}`).join(", ");
    db.query(`UPDATE users SET ${assignments} WHERE id = $id`).run({ ...update, id });
  },

  /** Whether this is the address of a picture this person uploaded. */
  isOwnPicture: (ownerId: number, url: string): boolean =>
    db.query("SELECT 1 FROM media WHERE url = ? AND owner_id = ? AND kind = 'image'").get(url, ownerId) !== null,

  photos: (authorId: number, viewerId: number, cursor: Cursor | null, limit: number): PhotoRow[] =>
    db.query<PhotoRow, Record<string, number | null>>(`
      SELECT m.id, p.id AS post_id, m.url, m.alt, p.created_at, p.id * 1000 + 999 - pm.position AS rank
      FROM posts p JOIN post_media pm ON pm.post_id = p.id JOIN media m ON m.id = pm.media_id
      WHERE p.author_id = $author AND m.kind = 'image' AND ${VISIBLE_POST}
        AND ($at IS NULL OR (p.created_at, p.id * 1000 + 999 - pm.position) < ($at, $rank))
      ORDER BY p.created_at DESC, rank DESC LIMIT $limit
    `).all({ author: authorId, viewer: viewerId, at: cursor?.at ?? null, rank: cursor?.id ?? null, limit }),
});
export type AccountRepository = ReturnType<typeof createAccountRepository>;
