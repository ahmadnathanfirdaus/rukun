import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { CODE_LENGTH, createFriendCode, parseFriendCode } from "../src/contexts/friends/friend-code.ts";
import { createTestApi, type TestApi } from "./support.ts";

let api: TestApi;
beforeAll(() => { api = createTestApi(); });
afterAll(() => api.stop());

describe("codes", () => {
  test("have no letters that look alike", () => {
    for (let i = 0; i < 200; i++) expect(createFriendCode()).toMatch(/^[2-9A-HJKMNP-Z]{8}$/);
    expect(new Set(Array.from({ length: 200 }, createFriendCode)).size).toBe(200);
  });

  test("can be typed the way people write them", () => {
    expect(parseFriendCode("abcd-2345")).toBe("ABCD2345");
    expect(parseFriendCode(" ABCD 2345 ")).toBe("ABCD2345");
    for (const text of ["", "ABCD234", "ABCD23456", "ABCD2340", "ABCD234I", "' OR 1=1"]) expect(parseFriendCode(text)).toBeNull();
    expect(CODE_LENGTH).toBe(8);
  });
});

describe("adding a friend by code", () => {
  test("the code stays the same until its owner asks for a new one", async () => {
    const ani = api.addUser();
    const { code } = (await api.call(ani, "GET", "/api/me/friend-code")).body;
    expect((await api.call(ani, "GET", "/api/me/friend-code")).body).toEqual({ code });
    const renewed = (await api.call(ani, "POST", "/api/me/friend-code")).body.code;
    expect(renewed).not.toBe(code);
    const budi = api.addUser();
    expect((await api.call(budi, "GET", `/api/friend-codes/${code}`)).status).toBe(404);
    expect((await api.call(budi, "GET", `/api/friend-codes/${renewed}`)).body).toMatchObject({ id: ani, relationship: "none" });
  });

  test("whoever has the code can only send a request", async () => {
    const [ani, budi] = [api.addUser(), api.addUser()];
    const { code } = (await api.call(ani, "GET", "/api/me/friend-code")).body;
    const found = (await api.call(budi, "GET", `/api/friend-codes/${code.toLowerCase()}`)).body;
    expect((await api.call(budi, "PUT", `/api/friends/${found.id}`)).body).toEqual({ relationship: "request_sent" });
    expect((await api.call(budi, "GET", `/api/friend-codes/${code}`)).body.relationship).toBe("request_sent");
    expect((await api.call(ani, "GET", `/api/friend-codes/${code}`)).body.relationship).toBe("self");
    expect((await api.call(ani, "PUT", `/api/friends/${ani}`)).status).toBe(422);
  });

  test("nobody sees the code of somebody else, and visitors see nothing", async () => {
    const ani = api.addUser("Kode Rahasia", { username: "kode.rahasia" });
    const { code } = (await api.call(ani, "GET", "/api/me/friend-code")).body;
    expect(JSON.stringify((await api.call(api.addUser(), "GET", "/api/users/kode.rahasia")).body)).not.toContain(code);
    expect((await api.call(null, "GET", `/api/friend-codes/${code}`)).status).toBe(401);
    expect((await api.call(null, "GET", "/api/me/friend-code")).status).toBe(401);
  });

  test("codes cannot be tried out one after the other", async () => {
    const curious = api.addUser();
    const answers = await Promise.all(Array.from({ length: 31 }, () => api.call(curious, "GET", `/api/friend-codes/${createFriendCode()}`)));
    expect(answers.filter((a) => a.status === 404)).toHaveLength(30);
    expect(answers.filter((a) => a.status === 429)).toHaveLength(1);
  });
});
