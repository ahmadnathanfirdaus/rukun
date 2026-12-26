import { expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openDatabase } from "../src/shared/database/open.ts";
import { loadMedia } from "../src/shared/media.ts";

test("an existing database keeps everything when media learns new kinds", () => {
  const folder = mkdtempSync(join(tmpdir(), "rukun-migration-"));
  const path = join(folder, "rukun.db");
  try {
    const old = openDatabase(path, "0001_schema.sql");
    old.run(`
      INSERT INTO users (id, username, email, password_hash, name, avatar_url, cover_url, created_at) VALUES (1, 'a', 'a@b.c', '-', 'A', '/a', '/c', 1);
      INSERT INTO media (id, owner_id, kind, url, width, height, alt, created_at) VALUES
        (5, 1, 'image', '/media/uploads/x.png', 4, 3, 'Photo', 9), (7, 1, 'image', '/media/generated/photo/1.svg', 1, 1, '', 9);
      INSERT INTO posts (id, author_id, audience, created_at) VALUES (1, 1, 'public', 1);
      INSERT INTO post_media VALUES (1, 0, 5), (1, 1, 7);
      INSERT INTO listings (id, seller_id, title, price, city, category, condition, created_at) VALUES (1, 1, 't', 1, 'c', 'home', 'good', 1);
      INSERT INTO listing_media VALUES (1, 0, 7);
      INSERT INTO conversations (id, created_at) VALUES (1, 1);
      INSERT INTO messages (id, conversation_id, sender_id, media_url, created_at) VALUES (1, 1, 1, '/media/uploads/x.png', 1), (2, 1, 1, '/media/generated/photo/1.svg', 1);
      INSERT INTO stories (id, author_id, media_url, created_at, expires_at) VALUES (1, 1, '/media/uploads/x.png', 1, 2);
    `);
    old.close();

    const db = openDatabase(path);
    const all = (sql: string) => db.query(sql).values();
    expect(all("SELECT id, url, alt, created_at, size_bytes FROM media ORDER BY id")).toEqual([
      [5, "/media/uploads/x.png", "Photo", 9, null], [7, "/media/generated/photo/1.svg", "", 9, null],
    ]);
    expect(all("SELECT media_id FROM post_media ORDER BY position")).toEqual([[5], [7]]);
    expect(all("SELECT media_id FROM listing_media")).toEqual([[7]]);
    expect(all("SELECT id, media_url, media_id FROM messages ORDER BY id")).toEqual([[1, "/media/uploads/x.png", 5], [2, "/media/generated/photo/1.svg", null]]);
    expect(all("SELECT media_id FROM stories")).toEqual([[5]]);

    // References work again, and the new kinds are allowed.
    db.run("INSERT INTO media (id, owner_id, kind, url, width, height, created_at) VALUES (8, 1, 'audio', '/x', 0, 0, 1)");
    expect(() => db.run("INSERT INTO media (owner_id, kind, url, width, height, created_at) VALUES (1, 'program', '/x', 0, 0, 1)")).toThrow();
    expect(() => db.run("INSERT INTO post_media VALUES (1, 2, 99)")).toThrow();
    db.run("DELETE FROM media WHERE id = 5");
    expect(all("SELECT media_id FROM post_media")).toEqual([[7]]);
    db.close();
    openDatabase(path).close();
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

test("media from before waveforms existed stays as it was", () => {
  const folder = mkdtempSync(join(tmpdir(), "rukun-migration-"));
  const path = join(folder, "rukun.db");
  try {
    const old = openDatabase(path, "0002_media_push.sql");
    old.run(`
      INSERT INTO users (id, username, email, password_hash, name, avatar_url, cover_url, created_at) VALUES (1, 'a', 'a@b.c', '-', 'A', '/a', '/c', 1);
      INSERT INTO media (id, owner_id, kind, url, width, height, created_at, duration_ms, mime_type) VALUES (5, 1, 'audio', '/media/uploads/x.m4a', 0, 0, 9, 4000, 'audio/mp4');
      INSERT INTO conversations (id, created_at) VALUES (1, 1);
      INSERT INTO messages (id, conversation_id, sender_id, media_id, created_at) VALUES (1, 1, 1, 5, 1);
    `);
    old.close();

    const db = openDatabase(path);
    expect(loadMedia(db, [5]).get(5)).toEqual({ id: 5, kind: "audio", url: "/media/uploads/x.m4a", width: 0, height: 0, alt: "", durationMs: 4000, mimeType: "audio/mp4" });
    expect(db.query("SELECT media_id FROM messages").values()).toEqual([[5]]);
    db.close();
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

test("events from before they could be cancelled keep their end", () => {
  const folder = mkdtempSync(join(tmpdir(), "rukun-migration-"));
  const path = join(folder, "rukun.db");
  try {
    const old = openDatabase(path, "0003_media_waveform.sql");
    old.run(`
      INSERT INTO users (id, username, email, password_hash, name, avatar_url, cover_url, created_at) VALUES (1, 'a', 'a@b.c', '-', 'A', '/a', '/c', 1);
      INSERT INTO events (id, host_id, title, cover_url, place, starts_at, ends_at) VALUES (1, 1, 't', '/e', 'p', 5, 9);
    `);
    old.close();
    const db = openDatabase(path);
    expect(db.query("SELECT ends_at, is_open_ended, cancelled_at FROM events").values()).toEqual([[9, 0, null]]);
    db.close();
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

test("browsers that subscribed before there was a language hear from Rukun in English", () => {
  const folder = mkdtempSync(join(tmpdir(), "rukun-migration-"));
  const path = join(folder, "rukun.db");
  try {
    const old = openDatabase(path, "0007_offers_and_guests.sql");
    old.run(`
      INSERT INTO users (id, username, email, password_hash, name, avatar_url, cover_url, created_at) VALUES (1, 'a', 'a@b.c', '-', 'A', '/a', '/c', 1);
      INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ('t', 1, 9);
      INSERT INTO push_subscriptions (user_id, session_hash, endpoint, p256dh, auth) VALUES (1, 't', 'https://push.test/1', 'p', 'a');
    `);
    old.close();
    const db = openDatabase(path);
    expect(db.query("SELECT endpoint, language FROM push_subscriptions").values()).toEqual([["https://push.test/1", "en"]]);
    db.close();
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});
