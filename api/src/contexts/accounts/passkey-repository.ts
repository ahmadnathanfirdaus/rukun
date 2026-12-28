import type { Database } from "bun:sqlite";
import type { StoredPasskey } from "compose-typescript/passkeys/server";
import type { Passkey } from "rukun-contract";

interface PasskeyRow {
  id: string;
  user_id: number;
  public_key: string;
  algorithm: number;
  counter: number;
  created_at: number;
  last_used_at: number | null;
}
const toStored = (row: PasskeyRow): StoredPasskey => ({ id: row.id, userId: String(row.user_id), publicKey: row.public_key, algorithm: row.algorithm, counter: row.counter });
const toPasskey = (row: PasskeyRow): Passkey => ({
  id: row.id, createdAt: new Date(row.created_at).toISOString(), lastUsedAt: row.last_used_at === null ? null : new Date(row.last_used_at).toISOString(),
});

export const createPasskeyRepository = (db: Database, now: () => number) => {
  const rowsOf = (userId: number): PasskeyRow[] => db.query<PasskeyRow, [number]>("SELECT * FROM passkeys WHERE user_id = ? ORDER BY created_at DESC, id").all(userId);
  return {
    find: (id: string): StoredPasskey | null => {
      const row = db.query<PasskeyRow, [string]>("SELECT * FROM passkeys WHERE id = ?").get(id);
      return row && toStored(row);
    },
    list: (userId: string): StoredPasskey[] => rowsOf(Number(userId)).map(toStored),
    save: ({ id, userId, publicKey, algorithm, counter }: StoredPasskey): void =>
      void db.query("INSERT INTO passkeys (id, user_id, public_key, algorithm, counter, created_at) VALUES (?, ?, ?, ?, ?, ?)").run(id, Number(userId), publicKey, algorithm, counter, now()),
    setCounter: (id: string, counter: number): void => void db.query("UPDATE passkeys SET counter = ?, last_used_at = ? WHERE id = ?").run(counter, now(), id),

    /** For the settings. */
    ofUser: (userId: number): Passkey[] => rowsOf(userId).map(toPasskey),
    /** false when this person has no such passkey. */
    remove: (id: string, userId: number): boolean => db.query("DELETE FROM passkeys WHERE id = ? AND user_id = ?").run(id, userId).changes > 0,

    keepQuestion: (tokenHash: string, question: string, expiresAt: number): void => {
      db.query("DELETE FROM passkey_questions WHERE expires_at <= ?").run(now());
      db.query("INSERT INTO passkey_questions (token_hash, question, expires_at) VALUES (?, ?, ?)").run(tokenHash, question, expiresAt);
    },
    /** Every question is there for one answer. */
    takeQuestion: (tokenHash: string): string | null =>
      db.query<{ question: string }, [string, number]>("DELETE FROM passkey_questions WHERE token_hash = ? AND expires_at > ? RETURNING question").get(tokenHash, now())?.question ?? null,
  };
};
export type PasskeyRepository = ReturnType<typeof createPasskeyRepository>;
