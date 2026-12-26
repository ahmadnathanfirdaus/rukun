import type { Database } from "bun:sqlite";
import { rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createSessions, SESSION_COOKIE } from "../src/contexts/accounts/sessions.ts";
import { readConfig, type Config } from "../src/config.ts";
import type { PushRequest } from "../src/contexts/push/transport.ts";
import { startServer } from "../src/server.ts";
import { openDatabase } from "../src/shared/database/open.ts";
import { orderedPair } from "../src/shared/people.ts";

/** A running API on a free port with an empty in-memory database, plus shortcuts to fill and call it. */
export const createTestApi = (overrides: Partial<Config> = {}) => {
  const db: Database = openDatabase(":memory:");
  const folder = join(tmpdir(), `rukun-${crypto.randomUUID()}`);
  const defaults = readConfig({});
  const config: Config = {
    ...defaults, port: 0, databasePath: ":memory:", uploadsPath: join(folder, "uploads"), demoLogin: true, trustProxy: false,
    seedWhenEmpty: false, secureCookies: false, push: { ...defaults.push, keyFile: join(folder, "vapid.json") }, ...overrides,
  };
  /** Push messages that would have left the machine, and the answer they get. */
  const pushes = { sent: [] as PushRequest[], status: 201, answer: async (): Promise<number> => pushes.status };
  const server = startServer(db, config, Date.now, async (request) => {
    pushes.sent.push(request);
    return pushes.answer();
  });
  const sessions = createSessions(db, Date.now);
  let count = 0;

  const insert = (table: string, row: Record<string, unknown>): number => {
    const columns = Object.keys(row);
    db.query(`INSERT INTO ${table} (${columns.join(", ")}) VALUES (${columns.map((c) => `$${c}`).join(", ")})`).run(row as never);
    return db.query<{ id: number }, []>("SELECT last_insert_rowid() AS id").get()!.id;
  };

  return {
    db, server, config, insert, pushes, sessions,
    addUser: (name = `Person ${++count}`, row: Record<string, unknown> = {}): number => {
      const username = `${name.toLowerCase().replace(/\W+/g, ".")}.${++count}`;
      return insert("users", {
        username, email: `${username}@example.test`, password_hash: "-", name, avatar_url: "/a.svg", cover_url: "/c.svg", created_at: Date.now(), ...row,
      });
    },
    befriend: (a: number, b: number): void => {
      const [user_a, user_b] = orderedPair(a, b);
      insert("friendships", { user_a, user_b, requested_by: a, created_at: Date.now(), accepted_at: Date.now() });
    },
    addPost: (author_id: number, row: Record<string, unknown> = {}): number =>
      insert("posts", { author_id, audience: "public", text: "Hello", created_at: Date.now(), ...row }),

    /** Calls the API as this user; pass null for a visitor. */
    call: async (userId: number | null, method: string, path: string, body?: unknown) => {
      const response = await fetch(new URL(path, server.url), {
        method,
        headers: userId ? { Cookie: `${SESSION_COOKIE}=${sessions.start(userId)}` } : {},
        ...(body !== undefined && { body: body instanceof FormData ? body : JSON.stringify(body) }),
      });
      const text = await response.text();
      const isJson = response.headers.get("Content-Type")?.includes("json");
      return { status: response.status, headers: response.headers, body: (isJson && text ? JSON.parse(text) : text) as any };
    },
    /** Opens /ws as this user and collects everything the server sends. */
    connect: async (userId: number) => {
      const events: any[] = [];
      const socket = new WebSocket(new URL("/ws", server.url).href.replace("http", "ws"), {
        headers: { Cookie: `${SESSION_COOKIE}=${sessions.start(userId)}` },
      } as never);
      socket.onmessage = (m) => events.push(JSON.parse(String(m.data)));
      await new Promise((done, fail) => { socket.onopen = done; socket.onerror = fail; });
      return { socket, events };
    },
    // Not awaited: Bun never settles this promise once the server itself has closed a socket.
    stop: (): void => {
      void server.stop(true);
      rmSync(folder, { recursive: true, force: true });
    },
  };
};
export type TestApi = ReturnType<typeof createTestApi>;
