import { afterAll, describe, expect, test } from "bun:test";
import { DEMO_ACCOUNT } from "../seed/demo-account.ts";
import { DEMO_ID } from "../seed/people.ts";
import { seedDatabase } from "../seed/index.ts";
import { CITIES } from "../seed/text/places.ts";
import { TEXTS } from "../seed/text/languages.ts";
import { openDatabase } from "../src/shared/database/open.ts";
import { VISIBLE_POST } from "../src/shared/visibility.ts";

const NOW = Date.UTC(2026, 5, 17, 9, 30);
const DAY = 24 * 60 * 60 * 1000;

const db = openDatabase(":memory:");
const started = performance.now();
seedDatabase(db, { now: NOW });
const duration = performance.now() - started;
afterAll(() => db.close());

type Params = Record<string, string | number>;
/** The single value of a query. */
const one = (sql: string, params: Params = {}): any => Object.values(db.query<Record<string, unknown>, Params>(sql).get(params)!)[0];
const all = <T = any>(sql: string, params: Params = {}): T[] => db.query<T, Params>(sql).all(params);
const none = (sql: string, params: Params = {}): void => expect(one(`SELECT count(*) FROM (${sql})`, params)).toBe(0);
const viewer = DEMO_ID;

describe("dummy data", () => {
  test("is complete and quick to make", () => {
    expect(duration).toBeLessThan(5000);
    const counts: Record<string, number> = {
      users: 600, groups: 60, posts: 6000, comments: 45_000, stories: 250, conversations: 500, messages: 20_000, events: 90, listings: 700,
    };
    for (const [table, count] of Object.entries(counts)) expect(one(`SELECT count(*) FROM ${table}`), table).toBe(count);
    expect(one("SELECT count(*) FROM friendships WHERE accepted_at IS NOT NULL")).toBe(15_000);
    expect(one("SELECT (SELECT count(*) FROM post_reactions) + (SELECT count(*) FROM comment_reactions)")).toBe(180_000);
    for (const table of ["saved_posts", "notifications", "story_views", "event_responses", "listing_media", "post_media"]) expect(one(`SELECT count(*) FROM ${table}`), table).toBeGreaterThan(1000);
    expect(all("PRAGMA foreign_key_check")).toEqual([]);
  });

  test("is the same for the same seed and time", () => {
    const dump = (seed: number) => {
      const other = openDatabase(":memory:");
      seedDatabase(other, { now: NOW, seed });
      const tables = other.query<{ name: string }, []>("SELECT name FROM sqlite_master WHERE type = 'table' AND name <> 'schema_migrations' ORDER BY name").all();
      const hash = new Bun.CryptoHasher("sha256");
      for (const { name } of tables) for (const row of other.query(`SELECT * FROM ${name}`).values()) hash.update(JSON.stringify(row.filter((v) => !String(v).startsWith("$argon2"))));
      other.close();
      return hash.digest("hex");
    };
    expect(dump(1)).toBe(dump(1));
    expect(dump(2)).not.toBe(dump(1));
  }, 30_000);

  test("has nothing from the future except events", () => {
    for (const [table, column] of [["users", "created_at"], ["users", "last_seen_at"], ["friendships", "accepted_at"], ["group_members", "joined_at"], ["posts", "created_at"], ["posts", "edited_at"], ["comments", "created_at"], ["post_reactions", "created_at"], ["comment_reactions", "created_at"], ["stories", "created_at"], ["messages", "created_at"], ["notifications", "created_at"], ["listings", "created_at"], ["saved_posts", "saved_at"]]) {
      expect(one(`SELECT max(${column}) FROM ${table}`), `${table}.${column}`).toBeLessThanOrEqual(NOW);
    }
    none("SELECT 1 FROM posts p JOIN users u ON u.id = p.author_id WHERE p.created_at < u.created_at");
    none("SELECT 1 FROM comments c JOIN posts p ON p.id = c.post_id WHERE c.created_at < p.created_at");
    expect(one("SELECT count(*) FROM events WHERE starts_at > $now", { now: NOW })).toBeWithin(35, 56);
    none("SELECT 1 FROM events WHERE ends_at <= starts_at");
    expect(one("SELECT count(*) FROM events WHERE is_open_ended = 1")).toBeWithin(5, 20);
    expect(one("SELECT count(*) FROM events WHERE cancelled_at < $now AND starts_at > $now", { now: NOW })).toBeWithin(1, 8);
  });

  test("gives everyone a usable name and address", () => {
    none("SELECT 1 FROM users WHERE username NOT GLOB '[a-z]*.[a-z]*' OR username GLOB '*[^a-z.]*'");
    const emails = all<{ email: string }>("SELECT email FROM users").map((r) => r.email);
    expect(emails.every((e) => /^[a-z.]+@(example|rukun)\.test$/.test(e))).toBeTrue();
    none("SELECT 1 FROM users WHERE birthday > date($now / 1000, 'unixepoch', '-17 years')", { now: NOW });
  });

  test("leaves no template marks in the texts", () => {
    for (const [table, column] of [["posts", "text"], ["comments", "text"], ["messages", "text"], ["stories", "text"], ["post_reports", "note"], ["offers", "note"], ["seller_reviews", "text"], ["events", "title"], ["events", "description"], ["listings", "title"], ["listings", "description"], ["users", "bio"], ["users", "work"], ["groups", "description"]]) {
      none(`SELECT 1 FROM ${table} WHERE ${column} GLOB '*[][{}|]*' OR ${column} LIKE '%=>%' OR ${column} LIKE '%undefined%' OR ${column} LIKE '%(photo:%'`);
    }
    none("SELECT 1 FROM comments WHERE text = ''");
    none("SELECT 1 FROM messages WHERE text = '' AND media_url IS NULL");
  });

  test("knows friends as ordered pairs that live near each other", () => {
    none("SELECT 1 FROM friendships WHERE user_a >= user_b OR requested_by NOT IN (user_a, user_b) OR accepted_at < created_at");
    expect(one("SELECT count(*) FROM friendships WHERE accepted_at IS NULL")).toBeGreaterThan(300);
    const sameCity = one("SELECT avg(a.city = b.city) FROM friendships f JOIN users a ON a.id = f.user_a JOIN users b ON b.id = f.user_b WHERE f.accepted_at IS NOT NULL");
    expect(sameCity).toBeGreaterThan(0.2);
  });

  test("posts more in the last days, and a few posts are far more popular", () => {
    const perDay = (from: number, to: number) => one("SELECT count(*) FROM posts WHERE created_at BETWEEN $from AND $to", { from: NOW - to * DAY, to: NOW - from * DAY }) / (to - from);
    expect(perDay(0, 3)).toBeGreaterThan(perDay(20, 60) * 3);
    expect(one("SELECT count(DISTINCT date(created_at / 1000, 'unixepoch')) FROM posts")).toBeGreaterThan(300);
    const reactions = all<{ c: number }>("SELECT count(r.user_id) AS c FROM posts p LEFT JOIN post_reactions r ON r.post_id = p.id GROUP BY p.id ORDER BY c DESC").map((r) => r.c);
    expect(reactions[0]).toBeGreaterThan(100);
    expect(reactions[3000]).toBeLessThan(25);
  });

  test("uses every kind of post", () => {
    for (const [column, values] of [["audience", 3], ["background", 6], ["feeling", 8]] as const) expect(one(`SELECT count(DISTINCT ${column}) FROM posts`), column).toBe(values);
    expect(all("SELECT DISTINCT count(*) AS c FROM post_media GROUP BY post_id ORDER BY c").map((r) => r.c)).toEqual([1, 2, 3, 4, 5, 6]);
    none("SELECT 1 FROM posts p WHERE background IS NOT NULL AND (length(text) > 130 OR EXISTS (SELECT 1 FROM post_media m WHERE m.post_id = p.id))");
    none("SELECT 1 FROM posts p WHERE text = '' AND is_share = 0");
    expect(one("SELECT count(*) FROM posts WHERE location IS NOT NULL")).toBeGreaterThan(500);
    expect(one("SELECT count(*) FROM posts WHERE is_share = 1")).toBeGreaterThan(300);
    none("SELECT 1 FROM posts s JOIN posts o ON o.id = s.shared_post_id WHERE o.is_share = 1 OR o.audience <> 'public' OR o.group_id IS NOT NULL OR o.created_at >= s.created_at");
    none("SELECT 1 FROM posts WHERE is_share <> (shared_post_id IS NOT NULL)");
  });

  test("only lets people respond to posts they can see", () => {
    none("SELECT 1 FROM posts p WHERE group_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM group_members m WHERE m.group_id = p.group_id AND m.user_id = p.author_id AND m.role <> 'requested' AND m.joined_at <= p.created_at)");
    for (const [table, person] of [["comments", "author_id"], ["post_reactions", "user_id"], ["saved_posts", "user_id"]]) {
      none(`SELECT 1 FROM ${table} x JOIN posts p ON p.id = x.post_id WHERE NOT ${VISIBLE_POST.replaceAll("$viewer", `x.${person}`)}`);
    }
    none(`SELECT 1 FROM comment_reactions x JOIN comments c ON c.id = x.comment_id JOIN posts p ON p.id = c.post_id WHERE NOT ${VISIBLE_POST.replaceAll("$viewer", "x.user_id")}`);
    none("SELECT 1 FROM comments x JOIN posts p ON p.id = x.post_id WHERE p.group_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM group_members m WHERE m.group_id = p.group_id AND m.user_id = x.author_id AND m.role <> 'requested')");
  });

  test("is in English, with a fifth of the posts and comments in Indonesian", () => {
    const wordsOf = (text: string): string[] => text.toLowerCase().match(/\p{L}+/gu) ?? [];
    const english = new Set(wordsOf(JSON.stringify([TEXTS.en, CITIES])));
    const indonesian = new Set(wordsOf(JSON.stringify(TEXTS.id)).filter((word) => !english.has(word)));
    const isIndonesian = (text: string): boolean => wordsOf(text).filter((word) => indonesian.has(word)).length > wordsOf(text).length * 0.4;
    // Names of people and places stay Indonesian.
    const share = (texts: string[]) => texts.filter(isIndonesian).length / texts.length;
    const textsOf = (sql: string) => all<{ text: string }>(sql).map((r) => r.text);
    expect(share(textsOf("SELECT text FROM posts WHERE is_share = 0"))).toBeWithin(0.15, 0.25);
    const indonesianPosts = new Set(all<{ id: number; text: string }>("SELECT coalesce(o.id, p.id) AS id, coalesce(o.text, p.text) AS text FROM posts p LEFT JOIN posts o ON o.id = p.shared_post_id").filter((p) => isIndonesian(p.text)).map((p) => p.id));
    const comments = all<{ id: number }>("SELECT coalesce(p.shared_post_id, p.id) AS id FROM comments c JOIN posts p ON p.id = c.post_id");
    expect(comments.filter((c) => indonesianPosts.has(c.id)).length / comments.length).toBeWithin(0.15, 0.25);
    for (const sql of [
      "SELECT text FROM messages", "SELECT text FROM stories WHERE text IS NOT NULL", "SELECT title || ' ' || description AS text FROM events", "SELECT title || ' ' || description AS text FROM listings",
      "SELECT name || ' ' || description AS text FROM groups", "SELECT bio || ' ' || coalesce(work, '') || ' ' || coalesce(education, '') AS text FROM users", "SELECT note AS text FROM offers", "SELECT text FROM seller_reviews", "SELECT note AS text FROM post_reports", "SELECT alt AS text FROM media",
    ]) expect(textsOf(sql).filter(isIndonesian), sql).toEqual([]);
  });

  test("nests replies one level deep, after what they answer", () => {
    expect(one("SELECT count(*) FROM comments WHERE parent_id IS NOT NULL")).toBeGreaterThan(8000);
    none("SELECT 1 FROM comments r JOIN comments c ON c.id = r.parent_id WHERE c.parent_id IS NOT NULL OR c.post_id <> r.post_id OR c.id >= r.id OR c.created_at > r.created_at");
  });

  test("lets reactions fit the mood", () => {
    const kinds = all<{ kind: string }>("SELECT DISTINCT kind FROM post_reactions").map((r) => r.kind).sort();
    expect(kinds).toEqual(["angry", "care", "haha", "like", "love", "sad", "wow"]);
    const share = (kind: string, like: string) => one("SELECT avg(r.kind = $kind) FROM post_reactions r JOIN posts p ON p.id = r.post_id WHERE p.text LIKE $like", { kind, like });
    expect(share("haha", "%sleeps in the box%")).toBeGreaterThan(0.4);
    expect(share("haha", "%Lost: % cat, short tail%")).toBe(0);
  });

  test("registers pictures with their real size and a description", () => {
    none("SELECT 1 FROM media WHERE alt = '' OR url NOT GLOB '/media/generated/*/*.svg'");
    const seed = "CAST(replace(replace(url, '/media/generated/photo/', ''), '.svg', '') AS INTEGER)";
    none(`SELECT 1 FROM media WHERE url LIKE '%/photo/%' AND (width <> iif(${seed} % 2, 900, 1200) OR height <> iif(${seed} % 2, 1200, 900))`);
    none("SELECT 1 FROM media WHERE url LIKE '%/listing/%' AND (width <> 900 OR height <> 900)");
    none("SELECT 1 FROM post_media x JOIN media m ON m.id = x.media_id JOIN posts p ON p.id = x.post_id WHERE m.owner_id <> p.author_id");
    none("SELECT 1 FROM listing_media x JOIN media m ON m.id = x.media_id JOIN listings l ON l.id = x.listing_id WHERE m.owner_id <> l.seller_id");
    none("SELECT 1 FROM listings l WHERE NOT EXISTS (SELECT 1 FROM listing_media m WHERE m.listing_id = l.id AND m.position = 0)");
  });

  test("spreads groups and listings over all categories", () => {
    expect(all("SELECT category, count(*) AS c FROM groups GROUP BY category ORDER BY category")).toEqual(
      ["arts", "business", "food", "hobbies", "learning", "local", "parenting", "sports", "technology", "travel"].map((category) => ({ category, c: 6 })));
    expect(one("SELECT count(DISTINCT category) FROM listings")).toBe(8);
    expect(one("SELECT count(DISTINCT condition) FROM listings")).toBe(4);
    none("SELECT 1 FROM groups g WHERE NOT EXISTS (SELECT 1 FROM group_members m WHERE m.group_id = g.id AND m.role = 'admin')");
  });

  test("keeps chats between friends, in order, with a sensible read position", () => {
    none("SELECT 1 FROM messages a JOIN messages b ON b.id = a.id + 1 WHERE b.created_at < a.created_at");
    none("SELECT 1 FROM messages m WHERE NOT EXISTS (SELECT 1 FROM conversation_members c WHERE c.conversation_id = m.conversation_id AND c.user_id = m.sender_id)");
    none("SELECT 1 FROM conversations c WHERE direct_key IS NOT NULL AND direct_key <> (SELECT min(user_id) || ':' || max(user_id) FROM conversation_members m WHERE m.conversation_id = c.id)");
    none("SELECT 1 FROM conversations c WHERE direct_key IS NOT NULL AND NOT EXISTS (SELECT 1 FROM friendships f WHERE f.accepted_at IS NOT NULL AND f.user_a || ':' || f.user_b = c.direct_key)");
    none("SELECT 1 FROM conversations c WHERE direct_key IS NULL AND (name IS NULL OR (SELECT count(*) FROM conversation_members m WHERE m.conversation_id = c.id) < 4)");
    none("SELECT 1 FROM conversation_members c WHERE last_read_message_id > 0 AND NOT EXISTS (SELECT 1 FROM messages m WHERE m.id = c.last_read_message_id AND m.conversation_id = c.conversation_id)");
  });

  test("has reports and a log for the people who look after groups", () => {
    none("SELECT 1 FROM post_reports r JOIN posts p ON p.id = r.post_id WHERE p.group_id <> r.group_id OR p.author_id <> r.author_id OR r.reporter_id = r.author_id OR r.created_at < p.created_at");
    none("SELECT 1 FROM post_reports r WHERE NOT EXISTS (SELECT 1 FROM group_members m WHERE m.group_id = r.group_id AND m.user_id = r.reporter_id AND m.role <> 'requested')");
    none("SELECT 1 FROM post_reports WHERE (status = 'open') <> (handled_at IS NULL) OR handled_at < created_at OR handled_at > $now", { now: NOW });
    none("SELECT 1 FROM group_log l WHERE NOT EXISTS (SELECT 1 FROM group_members m WHERE m.group_id = l.group_id AND m.user_id = l.actor_id AND m.role = 'admin' AND m.joined_at <= l.created_at) OR l.created_at > $now", { now: NOW });
    expect(all("SELECT count(*) AS c FROM post_reports r JOIN group_members m ON m.group_id = r.group_id AND m.role = 'admin' AND m.user_id = $viewer WHERE r.status = 'open' GROUP BY r.group_id", { viewer }).map((r) => r.c)).toEqual([9, 9]);
  });

  test("has offers that fit their listing", () => {
    none("SELECT 1 FROM offers o JOIN listings l ON l.id = o.listing_id WHERE o.buyer_id = l.seller_id OR o.created_at < l.created_at OR o.price > l.price + 5000");
    none("SELECT 1 FROM offers WHERE answered_at < created_at OR done_at < answered_at OR max(created_at, coalesce(answered_at, 0), coalesce(done_at, 0)) > $now", { now: NOW });
    none("SELECT 1 FROM offers o JOIN listings l ON l.id = o.listing_id WHERE l.is_sold <> 1 AND o.status = 'done' OR l.is_sold = 1 AND o.status IN ('waiting', 'accepted')");
    none("SELECT 1 FROM seller_reviews r JOIN offers o ON o.id = r.offer_id WHERE o.status <> 'done' OR o.buyer_id <> r.buyer_id");
    expect(all("SELECT status, count(*) AS c FROM offers WHERE buyer_id = $viewer GROUP BY status ORDER BY status", { viewer })).toEqual([
      { status: "accepted", c: 1 }, { status: "declined", c: 1 }, { status: "done", c: 2 }, { status: "waiting", c: 1 },
    ]);
  });

  test("has stories that are all still visible", () => {
    none("SELECT 1 FROM stories WHERE expires_at <= $now OR expires_at <> created_at + $day", { now: NOW, day: DAY });
    none("SELECT 1 FROM stories WHERE media_url IS NULL AND (text IS NULL OR background IS NULL)");
    none("SELECT 1 FROM story_views v JOIN stories s ON s.id = v.story_id WHERE v.user_id = s.author_id");
  });
});

describe("demo account", () => {
  test("can sign in, and nobody else can", () => {
    expect(one("SELECT id FROM users WHERE email = $email", { email: DEMO_ACCOUNT.email })).toBe(DEMO_ID);
    const hashes = all<{ hash: string }>("SELECT DISTINCT password_hash AS hash FROM users ORDER BY id = $viewer DESC", { viewer });
    expect(hashes).toHaveLength(2);
    expect(Bun.password.verifySync(DEMO_ACCOUNT.password, hashes[0].hash)).toBeTrue();
    expect(Bun.password.verifySync(DEMO_ACCOUNT.password, hashes[1].hash)).toBeFalse();
  });

  test("has friends, requests, groups, and things of its own", () => {
    expect(one("SELECT count(*) FROM friends WHERE user_id = $viewer", { viewer })).toBe(180);
    expect(one("SELECT count(*) FROM friendships WHERE $viewer IN (user_a, user_b) AND requested_by <> $viewer AND accepted_at IS NULL", { viewer })).toBe(12);
    expect(all("SELECT role, count(*) AS c FROM group_members WHERE user_id = $viewer GROUP BY role ORDER BY role", { viewer })).toEqual([{ role: "admin", c: 2 }, { role: "member", c: 8 }]);
    expect(one("SELECT count(*) FROM posts WHERE author_id = $viewer", { viewer })).toBeGreaterThanOrEqual(48);
    expect(one("SELECT max(c) FROM (SELECT count(*) AS c FROM post_reactions r JOIN posts p ON p.id = r.post_id WHERE p.author_id = $viewer GROUP BY p.id)", { viewer })).toBeGreaterThan(80);
    expect(one("SELECT count(*) FROM listings WHERE seller_id = $viewer", { viewer })).toBe(5);
    expect(one("SELECT count(*) FROM events WHERE host_id = $viewer", { viewer })).toBe(3);
    expect(one("SELECT count(*) FROM event_responses WHERE user_id = $viewer", { viewer })).toBeGreaterThan(5);
    expect(one("SELECT count(*) FROM saved_posts WHERE user_id = $viewer", { viewer })).toBe(26);
    expect(one("SELECT count(*) FROM stories WHERE author_id = $viewer", { viewer })).toBe(2);
  });

  test("has 25 unread notifications of every kind about different things", () => {
    const unread = all("SELECT * FROM notifications WHERE user_id = $viewer AND read_at IS NULL", { viewer });
    expect(unread).toHaveLength(25);
    expect(new Set(unread.map((n) => n.kind)).size).toBe(15);
    expect(new Set(unread.map((n) => `${n.kind}:${n.post_id}:${n.comment_id}:${n.event_id}:${n.group_id}:${n.listing_id}:${n.post_id ? "" : n.actor_id}`)).size).toBe(25);
    expect(one("SELECT count(*) FROM notifications WHERE user_id = $viewer AND read_at IS NOT NULL", { viewer })).toBeGreaterThan(100);
    none("SELECT 1 FROM notifications WHERE user_id = actor_id");
    none(`SELECT 1 FROM notifications n JOIN posts p ON p.id = n.post_id WHERE NOT ${VISIBLE_POST.replaceAll("$viewer", "n.user_id")}`);
  });

  test("has 30 chats, some unread", () => {
    expect(one("SELECT count(*) FROM conversation_members WHERE user_id = $viewer", { viewer })).toBe(30);
    const unread = one(`SELECT count(*) FROM conversation_members c WHERE user_id = $viewer AND EXISTS (
      SELECT 1 FROM messages m WHERE m.conversation_id = c.conversation_id AND m.id > c.last_read_message_id AND m.sender_id <> $viewer)`, { viewer });
    expect(unread).toBe(7);
  });

  test("sees a feed without repeated texts", () => {
    const texts = all<{ text: string }>(`SELECT p.text FROM posts p WHERE is_share = 0 AND ${VISIBLE_POST} AND (
      p.author_id IN (SELECT friend_id FROM friends WHERE user_id = $viewer) OR p.group_id IN (SELECT group_id FROM group_members WHERE user_id = $viewer))
      ORDER BY created_at DESC LIMIT 60`, { viewer }).map((r) => r.text);
    expect(new Set(texts.map((t) => t.slice(0, 24))).size).toBeGreaterThanOrEqual(56);
  });
});
