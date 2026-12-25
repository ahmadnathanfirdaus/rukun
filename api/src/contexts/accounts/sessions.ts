import type { Database } from "bun:sqlite";

export const SESSION_COOKIE = "rukun_session";
export const SESSION_DAYS = 30;

export const hashToken = (token: string): string => new Bun.CryptoHasher("sha256").update(token).digest("hex");

/** Only a hash of each token is stored, so a leaked database does not leak sessions. */
export const createSessions = (db: Database, now: () => number) => ({
  start(userId: number): string {
    const token = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64url");
    db.query("DELETE FROM sessions WHERE expires_at < ?").run(now());
    db.query("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)")
      .run(hashToken(token), userId, now() + SESSION_DAYS * 86_400_000);
    return token;
  },
  userOf(token: string): number | null {
    return db.query<{ user_id: number }, [string, number]>("SELECT user_id FROM sessions WHERE token_hash = ? AND expires_at > ?")
      .get(hashToken(token), now())?.user_id ?? null;
  },
  end(token: string): void {
    db.query("DELETE FROM sessions WHERE token_hash = ?").run(hashToken(token));
  },
  /** Signs this person out everywhere except where `token` is used. */
  endOthers(userId: number, token: string): void {
    db.query("DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?").run(userId, hashToken(token));
  },
});
export type Sessions = ReturnType<typeof createSessions>;

export const readSessionCookie = (request: Request): string | null =>
  new Bun.CookieMap(request.headers.get("Cookie") ?? "").get(SESSION_COOKIE);

const writeCookie = (value: string, maxAgeSeconds: number, secure: boolean): string =>
  `${SESSION_COOKIE}=${value}; Path=/; Max-Age=${maxAgeSeconds}; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`;

export const sessionCookie = (token: string, secure: boolean): string => writeCookie(token, SESSION_DAYS * 86_400, secure);
export const expiredSessionCookie = (secure: boolean): string => writeCookie("", 0, secure);
