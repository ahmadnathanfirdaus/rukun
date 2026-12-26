import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { hashPassword } from "../src/contexts/accounts/passwords.ts";
import { createAccountRepository } from "../src/contexts/accounts/repository.ts";
import { createAccountService } from "../src/contexts/accounts/service.ts";
import { SESSION_COOKIE } from "../src/contexts/accounts/sessions.ts";
import { pickUsername, usernameBase } from "../src/contexts/accounts/usernames.ts";
import { parseProfileUpdate, parseRegistration } from "../src/contexts/accounts/validation.ts";
import { startServer } from "../src/server.ts";
import { createGuessDelay } from "../src/shared/http/guess-delay.ts";
import { createAppEvents } from "../src/shared/app-events.ts";
import { ValidationFailed, type TooManyRequests } from "../src/shared/http/errors.ts";
import { createTestApi, type TestApi } from "./support.ts";

let api: TestApi;
beforeAll(() => { api = createTestApi(); });
afterAll(() => api.stop());

const PASSWORD = "secret password";
const registration = (row: Record<string, unknown> = {}) => ({
  firstName: "Budi", lastName: "Santoso", email: "budi@example.test", password: PASSWORD, birthday: "1995-04-12", ...row,
});
/** Like api.call, but with a real cookie, the way a browser does it. */
const send = async (method: string, path: string, body?: unknown, cookie?: string, server = api.server) => {
  const response = await fetch(new URL(path, server.url), {
    method, headers: cookie ? { Cookie: cookie } : {}, ...(body !== undefined && { body: JSON.stringify(body) }),
  });
  const setCookie = response.headers.get("Set-Cookie") ?? "";
  return { status: response.status, headers: response.headers, body: (await response.json()) as any, setCookie, cookie: setCookie.split(";")[0] };
};
const addAccount = async (email: string, password = PASSWORD): Promise<number> =>
  api.addUser(undefined, { email, password_hash: await hashPassword(password) });
const errorsOf = (run: () => unknown) => {
  try {
    run();
  } catch (error) {
    if (error instanceof ValidationFailed) return error.fields;
    throw error;
  }
  return null;
};

describe("registration", () => {
  test("creates the account and signs in", async () => {
    const r = await send("POST", "/api/accounts", registration({ email: "Budi@Example.test", firstName: " Budi  Eka " }));
    expect(r.status).toBe(200);
    expect(r.body).toEqual({
      id: r.body.id, username: "budi.eka.santoso", name: "Budi Eka Santoso", email: "budi@example.test", isOnline: true,
      avatarUrl: `/media/generated/avatar/${r.body.id}.svg`, coverUrl: `/media/generated/cover/${r.body.id}.svg`,
    });
    expect((await send("GET", "/api/me", undefined, r.cookie)).body).toEqual(r.body);
    const { password_hash } = api.db.query<{ password_hash: string }, [number]>("SELECT password_hash FROM users WHERE id = ?").get(r.body.id)!;
    expect(password_hash).toStartWith("$argon2id$");
  });

  test("refuses an email that is in use, whatever its case", async () => {
    api.addUser("Owner", { email: "taken@example.test" });
    const r = await send("POST", "/api/accounts", registration({ email: "TAKEN@example.test" }));
    expect(r.status).toBe(422);
    expect(r.body).toEqual({ error: "invalid", fields: { email: "taken" } });
    expect(r.setCookie).toBe("");
  });

  test("simultaneous registrations get different usernames, and one email only once", async () => {
    const same = await Promise.all([1, 2, 3].map((n) => send("POST", "/api/accounts", registration({ firstName: "Citra", lastName: "", email: `citra${n}@example.test` }))));
    expect(same.map((r) => r.body.username).sort()).toEqual(["citra", "citra.2", "citra.3"]);
    const twice = await Promise.all([1, 2].map(() => send("POST", "/api/accounts", registration({ email: "twin@example.test" }))));
    expect(twice.map((r) => r.status).sort()).toEqual([200, 422]);
  });

  test("checks every field", () => {
    const now = Date.parse("2026-06-15T10:00:00Z");
    const check = (row: Record<string, unknown>) => errorsOf(() => parseRegistration(registration(row), now));
    expect(errorsOf(() => parseRegistration({}, now))).toEqual({
      firstName: "required", email: "required", password: "required", birthday: "required",
    });
    expect(check({ password: "1234567" })).toEqual({ password: "too_short" });
    expect(check({ password: "12345678" })).toBeNull();
    expect(check({ password: "a".repeat(201) })).toEqual({ password: "too_long" });
    expect(check({ email: "not an email" })).toEqual({ email: "invalid" });
    expect(check({ firstName: "a".repeat(51) })).toEqual({ firstName: "too_long" });
    expect(check({ birthday: "2013-06-15" })).toBeNull();
    for (const birthday of ["2013-06-16", "2030-01-01", "1899-12-31", "2001-02-30", "12/04/1995", "1995-4-1"]) {
      expect(check({ birthday })).toEqual({ birthday: "invalid" });
    }
  });

  test("a text far too long is refused right away", () => {
    // Without a limit first, looking for an address in this takes minutes, and nobody else gets an answer meanwhile.
    const email = `a@${".".repeat(60_000)}@`;
    const start = performance.now();
    expect(errorsOf(() => parseRegistration(registration({ email }), Date.now()))).toEqual({ email: "too_long" });
    expect(performance.now() - start).toBeLessThan(200);
  });

  test("usernames avoid taken names and the app's own addresses", () => {
    expect(usernameBase("  Ayu Dewi-Lestari ")).toBe("ayu.dewi.lestari");
    expect(usernameBase("José Ñandú")).toBe("jose.nandu");
    expect(usernameBase("王小明")).toBe("user");
    expect(usernameBase("a".repeat(39) + " b")).toBe("a".repeat(39));
    expect(pickUsername("budi", new Set())).toBe("budi");
    expect(pickUsername("budi", new Set(["budi", "budi.2", "budi.4"]))).toBe("budi.3");
    for (const path of ["en", "id", "friends", "search", "settings", "messages", "notifications", "groups", "events", "marketplace", "posts", "saved", "api", "media", "ws"]) {
      expect(pickUsername(path, new Set())).toBe(`${path}.2`);
    }
  });

  test("is limited per address, without counting typing mistakes", async () => {
    const other = createTestApi();
    const register = (email: string) => send("POST", "/api/accounts", registration({ email }), undefined, other.server);
    for (let i = 0; i < 12; i++) expect((await register("wrong")).status).toBe(422);
    const results = await Promise.all(Array.from({ length: 11 }, (_, i) => register(`person${i}@example.test`)));
    expect(results.filter((r) => r.status === 429)).toHaveLength(1);
    other.stop();
  });
});

describe("session", () => {
  test("signing in sets a protected cookie", async () => {
    const id = await addAccount("signin@example.test");
    const r = await send("POST", "/api/session", { email: " SIGNIN@example.test ", password: PASSWORD });
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ id, email: "signin@example.test" });
    expect(r.body).not.toHaveProperty("password_hash");
    expect(r.setCookie).toMatch(new RegExp(`^${SESSION_COOKIE}=[\\w-]{43}; Path=/; Max-Age=2592000; HttpOnly; SameSite=Lax$`));
  });

  test("the cookie is HTTPS-only when configured, and the demo can be switched off", async () => {
    api.addUser("Closed Demo", { email: "closed@example.test", password_hash: await hashPassword(PASSWORD) });
    const server = startServer(api.db, { ...api.config, secureCookies: true, demoLogin: false });
    const r = await send("POST", "/api/session", { email: "closed@example.test", password: PASSWORD }, undefined, server);
    expect(r.setCookie).toEndWith("; Secure");
    expect((await send("POST", "/api/session/demo", {}, undefined, server)).status).toBe(404);
    server.stop(true);
  });

  test("an unknown email and a wrong password look the same", async () => {
    await addAccount("known@example.test");
    const attempt = async (email: string) => {
      const start = performance.now();
      const { status, body } = await send("POST", "/api/session", { email, password: "not this" });
      return { answer: { status, body }, time: performance.now() - start };
    };
    const [wrong, unknown] = [await attempt("known@example.test"), await attempt("nobody@example.test")];
    expect(wrong.answer).toEqual({ status: 422, body: { error: "invalid", fields: { password: "wrong" } } });
    expect(unknown.answer).toEqual(wrong.answer);
    expect(unknown.time).toBeGreaterThan(wrong.time / 4);
  });

  test("missing fields are named", async () => {
    expect((await send("POST", "/api/session", {})).body.fields).toEqual({ email: "required", password: "required" });
  });

  test("signing in again replaces the session of this browser", async () => {
    await addAccount("again@example.test");
    const first = await send("POST", "/api/session", { email: "again@example.test", password: PASSWORD });
    const second = await send("POST", "/api/session", { email: "again@example.test", password: PASSWORD }, first.cookie);
    expect((await send("GET", "/api/me", undefined, first.cookie)).status).toBe(401);
    expect((await send("GET", "/api/me", undefined, second.cookie)).status).toBe(200);
  });

  test("a session that is replaced loses its live connection too", async () => {
    const before = await addAccount("before@example.test");
    await addAccount("after@example.test");
    const { socket } = await api.connect(before);
    const closed = new Promise<number>((done) => { socket.onclose = (e) => done(e.code); });
    const first = await send("POST", "/api/session", { email: "before@example.test", password: PASSWORD });
    await send("POST", "/api/session", { email: "after@example.test", password: PASSWORD }, first.cookie);
    expect(await Promise.race([closed, Bun.sleep(1000)])).toBe(4001);
  });

  test("signing out ends it, also when it is already gone", async () => {
    await addAccount("leave@example.test");
    const { cookie } = await send("POST", "/api/session", { email: "leave@example.test", password: PASSWORD });
    const out = await send("DELETE", "/api/session", undefined, cookie);
    expect(out.status).toBe(200);
    expect(out.setCookie).toStartWith(`${SESSION_COOKIE}=; Path=/; Max-Age=0`);
    expect((await send("GET", "/api/me", undefined, cookie)).status).toBe(401);
    expect((await send("DELETE", "/api/session", undefined, cookie)).status).toBe(200);
  });

  test("the demo enters as the demo user once there is one", async () => {
    expect((await send("POST", "/api/session/demo", {})).status).toBe(404);
    const id = api.addUser("Demo", { email: "demo@rukun.test" });
    const r = await send("POST", "/api/session/demo", {});
    expect(r.body.id).toBe(id);
    expect((await send("GET", "/api/me", undefined, r.cookie)).body.id).toBe(id);
  });

  test("attempts are limited per address", async () => {
    const other = createTestApi();
    const attempts = await Promise.all(Array.from({ length: 22 }, (_, i) => send("POST", "/api/session", { email: `x${i}@example.test`, password: "a guess" }, undefined, other.server)));
    const blocked = attempts.filter((r) => r.status === 429);
    expect(blocked).toHaveLength(2);
    expect(Number(blocked[0].headers.get("Retry-After"))).toBeGreaterThan(0);
    other.stop();
  });
});

describe("guessing a password", () => {
  test("gets slower for one account, from any address, and never by more than a minute", () => {
    let time = 0;
    const delay = createGuessDelay(() => time);
    const waitFor = (key: string): number => {
      try {
        delay.guess(key);
        return 0;
      } catch (error) {
        return (error as TooManyRequests).retryAfterSeconds;
      }
    };
    const waits = Array.from({ length: 14 }, () => {
      const seconds = waitFor("a");
      time += seconds * 1000;
      if (seconds) delay.guess("a");
      return seconds;
    });
    expect(waits).toEqual([0, 0, 0, 0, 0, 1, 2, 4, 8, 16, 32, 60, 60, 60]);
    expect(waitFor("b")).toBe(0);
    delay.forget("a");
    expect(waitFor("a")).toBe(0);
  });

  test("the right one starts over", async () => {
    const other = createTestApi();
    const attempt = (password: string) => send("POST", "/api/session", { email: "Guess@example.test", password }, undefined, other.server);
    other.addUser("Guess", { email: "guess@example.test", password_hash: await Bun.password.hash(PASSWORD) });
    const statuses: number[] = [];
    for (const password of ["1", "2", "3", PASSWORD, "4", "5", "6", "7", "8", "9"]) statuses.push((await attempt(password)).status);
    expect(statuses).toEqual([422, 422, 422, 200, 422, 422, 422, 422, 422, 429]);
    other.stop();
  });
});

describe("password", () => {
  test("changing it signs out every other browser", async () => {
    const id = await addAccount("change@example.test");
    const signIn = (password: string) => send("POST", "/api/session", { email: "change@example.test", password });
    const [here, there] = [await signIn(PASSWORD), await signIn(PASSWORD)];
    const bystander = await addAccount("other@example.test");
    const other = await send("POST", "/api/session", { email: "other@example.test", password: PASSWORD });

    const r = await send("PUT", "/api/me/password", { current: PASSWORD, next: "the new password" }, here.cookie);
    expect(r.status).toBe(200);
    expect((await send("GET", "/api/me", undefined, here.cookie)).body.id).toBe(id);
    expect((await send("GET", "/api/me", undefined, there.cookie)).status).toBe(401);
    expect((await send("GET", "/api/me", undefined, other.cookie)).body.id).toBe(bystander);
    expect((await signIn(PASSWORD)).status).toBe(422);
    expect((await signIn("the new password")).status).toBe(200);
  });

  test("a sign-in with the old one that is still being checked does not get through", async () => {
    const id = await addAccount("race@example.test");
    const service = createAccountService({ repository: createAccountRepository(api.db), loadCards: () => [], events: createAppEvents(), now: Date.now });
    const entering = service.signIn({ email: "race@example.test", password: PASSWORD });
    api.db.query("UPDATE users SET password_hash = ? WHERE id = ?").run("changed meanwhile", id);
    await expect(entering).rejects.toThrow(ValidationFailed);
  });

  test("needs the current one and a long enough new one", async () => {
    const id = await addAccount("keep@example.test");
    const change = async (body: unknown) => (await api.call(id, "PUT", "/api/me/password", body)).body.fields;
    expect(await change({ current: "wrong", next: "the new password" })).toEqual({ current: "wrong" });
    expect(await change({ current: PASSWORD, next: "pendek" })).toEqual({ next: "too_short" });
    expect(await change({})).toEqual({ current: "required", next: "required" });
    expect((await api.call(null, "PUT", "/api/me/password", {})).status).toBe(401);
  });
});

describe("profile", () => {
  test("shows the relationship, mutual friends, and the birthday only to friends", async () => {
    const [ani, budi, citra] = ["Ani", "Budi", "Citra"].map((name) =>
      api.addUser(name, { birthday: "1990-01-02", city: "Bandung", avatar_url: `/${name}.svg`, created_at: Date.UTC(2020, 0, 1) }));
    api.befriend(ani, budi);
    api.befriend(budi, citra);
    const username = (id: number) => api.db.query<{ username: string }, [number]>("SELECT username FROM users WHERE id = ?").get(id)!.username;
    const view = async (viewer: number, id: number) => (await api.call(viewer, "GET", `/api/users/${username(id)}`)).body;

    expect(await view(ani, citra)).toEqual({
      id: citra, username: username(citra), name: "Citra", avatarUrl: "/Citra.svg", isOnline: false, relationship: "none",
      mutualFriendCount: 1, mutualAvatars: ["/Budi.svg"], coverUrl: "/c.svg", bio: "", work: null, education: null,
      city: "Bandung", hometown: null, birthday: null, joinedAt: "2020-01-01T00:00:00.000Z", friendCount: 1, interests: [],
    });
    expect(await view(ani, budi)).toMatchObject({ relationship: "friends", birthday: "1990-01-02", friendCount: 2 });
    expect(await view(ani, ani)).toMatchObject({ relationship: "self", birthday: "1990-01-02", mutualFriendCount: 0, isOnline: true });
    expect((await api.call(ani, "GET", `/api/users/${username(budi).toUpperCase()}`)).body.id).toBe(budi);
    expect((await api.call(ani, "GET", "/api/users/not.there")).status).toBe(404);
    expect((await api.call(null, "GET", `/api/users/${username(ani)}`)).status).toBe(401);
  });

  test("a pending request does not reveal the birthday", async () => {
    const [a, b] = [api.addUser(), api.addUser("Tertutup", { username: "tertutup", birthday: "1990-01-02" })];
    await api.call(a, "PUT", `/api/friends/${b}`);
    expect((await api.call(a, "GET", "/api/users/tertutup")).body).toMatchObject({ relationship: "request_sent", birthday: null });
  });

  test("updates only what was sent", async () => {
    const id = api.addUser("Dewi", { work: "Teacher", city: "Solo" });
    api.insert("media", { owner_id: id, kind: "image", url: "/media/uploads/a-1.webp", width: 1, height: 1, created_at: 1 });
    const r = await api.call(id, "PATCH", "/api/me/profile", { name: " Dewi   Ayu ", bio: "Hello", city: null, work: undefined, avatarUrl: "/media/uploads/a-1.webp" });
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ name: "Dewi Ayu", bio: "Hello", city: null, work: "Teacher", avatarUrl: "/media/uploads/a-1.webp", coverUrl: "/c.svg" });
    expect((await api.call(id, "GET", "/api/me")).body.name).toBe("Dewi Ayu");
    expect((await api.call(id, "PATCH", "/api/me/profile", {})).body).toEqual((await api.call(id, "GET", `/api/users/${r.body.username}`)).body);
  });

  test("refuses bad values and leaves other columns alone", async () => {
    const check = (input: Record<string, unknown>) => errorsOf(() => parseProfileUpdate(input));
    for (const avatarUrl of ["https://other.test/a.png", "//other.test/media/a.png", "/media/../api/me", "/media/a.svg?x=1", "/pictures/a.svg", "javascript:alert(1)"]) {
      expect(check({ avatarUrl })).toEqual({ avatarUrl: "invalid" });
    }
    expect(check({ coverUrl: null })).toEqual({ coverUrl: "required" });
    expect(check({ coverUrl: "/media/generated/cover/9.svg" })).toBeNull();
    expect(check({ name: "  " })).toEqual({ name: "required" });
    expect(check({ bio: "a".repeat(501), work: 5 })).toEqual({ bio: "too_long", work: "invalid" });
    expect(parseProfileUpdate({ email: "x@y.z", password_hash: "x", hometown: " " })).toEqual({ hometown: null });
  });
});

describe("photos", () => {
  const addPhotos = (author: number, count: number, row: Record<string, unknown> = {}, kind = "image") => {
    const post_id = api.addPost(author, row);
    return Array.from({ length: count }, (_, position) => {
      const media_id = api.insert("media", { owner_id: author, kind, url: `/media/uploads/${post_id}-${position}.webp`, width: 1, height: 1, alt: `Foto ${position}`, created_at: 1 });
      api.db.query("INSERT INTO post_media (post_id, position, media_id) VALUES (?, ?, ?)").run(post_id, position, media_id);
      return media_id;
    });
  };

  test("only those the viewer may see, newest first", async () => {
    const [author, friend, stranger] = [api.addUser("Foto", { username: "foto" }), api.addUser(), api.addUser()];
    api.befriend(author, friend);
    const open = addPhotos(author, 2, { created_at: 100 });
    const close = addPhotos(author, 1, { created_at: 300, audience: "friends" });
    const own = addPhotos(author, 1, { created_at: 200, audience: "only_me" });
    addPhotos(author, 1, { created_at: 400 }, "video");
    addPhotos(friend, 1);
    const seenBy = async (id: number) => (await api.call(id, "GET", "/api/users/foto/photos")).body.items.map((p: any) => p.id);
    expect(await seenBy(author)).toEqual([...close, ...own, ...open]);
    expect(await seenBy(friend)).toEqual([...close, ...open]);
    expect(await seenBy(stranger)).toEqual(open);
    const [first] = (await api.call(stranger, "GET", "/api/users/foto/photos")).body.items;
    expect(first).toEqual({ id: open[0], postId: expect.any(Number), url: expect.stringContaining("/media/uploads/"), alt: "Foto 0", createdAt: expect.any(String) });
    expect((await api.call(author, "GET", "/api/users/not.there/photos")).status).toBe(404);
  });

  test("pages do not skip or repeat photos of one post", async () => {
    const author = api.addUser("Album", { username: "album" });
    const later = addPhotos(author, 5, { created_at: 500 });
    const twin = addPhotos(author, 3, { created_at: 500 });
    const seen: number[] = [];
    let cursor: string | null = null;
    do {
      const { body }: { body: any } = await api.call(author, "GET", `/api/users/album/photos?limit=3${cursor ? `&cursor=${cursor}` : ""}`);
      seen.push(...body.items.map((p: any) => p.id));
      cursor = body.nextCursor;
    } while (cursor);
    expect(seen).toEqual([...twin, ...later]);
  });
});

describe("interests", () => {
  test("are a known few, in a fixed order", async () => {
    const me = api.addUser("Suka", { username: "suka.semua" });
    const update = (interests: unknown) => api.call(me, "PATCH", "/api/me/profile", { interests });
    expect((await update(["travel", "books", "travel"])).body.interests).toEqual(["books", "travel"]);
    expect((await api.call(me, "PATCH", "/api/me/profile", { bio: "Halo" })).body).toMatchObject({ bio: "Halo", interests: ["books", "travel"] });
    expect((await update(["books", "crime"])).body.fields).toEqual({ interests: "invalid" });
    expect((await update("books")).body.fields).toEqual({ interests: "invalid" });
    expect((await update([])).body.interests).toEqual([]);
  });
});

describe("photos by month", () => {
  test("count what the viewer may see", async () => {
    const [author, stranger] = [api.addUser("Album", { username: "album.foto" }), api.addUser()];
    const post = (created_at: number, audience: string) => {
      const post_id = api.addPost(author, { created_at, audience });
      const media_id = api.insert("media", { owner_id: author, kind: "image", url: `/media/uploads/${created_at}.webp`, width: 1, height: 1, created_at });
      api.insert("post_media", { post_id, position: 0, media_id });
    };
    // 20:00 on the last of March in London is already April in Jakarta.
    post(Date.UTC(2026, 2, 31, 20), "public");
    post(Date.UTC(2026, 2, 10), "public");
    post(Date.UTC(2026, 2, 11), "only_me");
    const months = async (viewer: number) => (await api.call(viewer, "GET", "/api/users/album.foto/photos/months")).body;
    expect(await months(author)).toEqual([{ month: "2026-04", count: 1 }, { month: "2026-03", count: 2 }]);
    expect(await months(stranger)).toEqual([{ month: "2026-04", count: 1 }, { month: "2026-03", count: 1 }]);
    const march = await api.call(stranger, "GET", "/api/users/album.foto/photos?month=2026-03");
    expect(march.body.items).toMatchObject([{ createdAt: "2026-03-10T00:00:00.000Z" }]);
    expect((await api.call(stranger, "GET", "/api/users/album.foto/photos?month=2026-13")).status).toBe(422);
  });
});
