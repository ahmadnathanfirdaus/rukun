import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { PersonCard, Relationship } from "rukun-contract";
import type { PeopleRepository } from "../src/domain/people/people.ts";
import { FriendControls } from "../src/presentation/people/friend-controls.ts";
import { FriendQuestion } from "../src/presentation/people/parts.ts";
import { RelationshipStore, learningPeople } from "../src/presentation/people/relationship-store.ts";
import { messages } from "../src/presentation/shell/locals.ts";
import { person, renderSignedIn, settle } from "./support.ts";

/** Answers are given by hand, to look at the screen while a request is still running. */
const manualServer = () => {
  const calls: { kind: "connect" | "disconnect"; answer: (r: Relationship) => void; fail: () => void }[] = [];
  const request = (kind: "connect" | "disconnect") => () =>
    new Promise<Relationship>((answer, reject) => void calls.push({ kind, answer, fail: () => reject(new Error("cut off")) }));
  return { calls, connect: vi.fn(request("connect")), disconnect: vi.fn(request("disconnect")) };
};

beforeAll(() => FriendQuestion.preload());

let screen: ReturnType<typeof renderSignedIn> | null = null;
afterEach(() => {
  screen?.dispose();
  screen = null;
  messages.dismiss();
});
const buttons = () => [...screen!.container.querySelectorAll<HTMLButtonElement>("button")];
const labels = () => buttons().map((b) => b.textContent);
const press = async (text: string) => {
  buttons().find((b) => b.textContent === text)!.click();
  await settle();
};
const show = (server: ReturnType<typeof manualServer>, ...people: PersonCard[]) => {
  const store = new RelationshipStore(server);
  screen = renderSignedIn(() => {
    // Two different call sites, like a list and a profile.
    FriendControls(people[0], store);
    if (people[1]) FriendControls(people[1], store);
  });
  return store;
};

describe("FriendControls", () => {
  it("shows the right actions for every relationship", () => {
    const expected: Record<Relationship, string[]> = {
      self: [], none: ["Tambah teman"], request_sent: ["Batalkan permintaan"], request_received: ["Terima", "Tolak"], friends: ["Teman"],
    };
    for (const [relationship, texts] of Object.entries(expected)) {
      show(manualServer(), person(2, { relationship: relationship as Relationship }));
      expect(labels()).toEqual(texts);
      screen!.dispose();
      screen = null;
    }
  });

  it("changes right away in both places that show the person, and goes back when the server fails", async () => {
    const server = manualServer();
    show(server, person(2), person(2));
    await press("Tambah teman");
    expect(labels()).toEqual(["Batalkan permintaan", "Batalkan permintaan"]);
    server.calls[0].fail();
    await settle();
    expect(labels()).toEqual(["Tambah teman", "Tambah teman"]);
    expect(messages.current.value?.text).toBe("Belum berhasil. Coba lagi sebentar lagi.");
  });

  it("keeps the same button element, so focus is not lost", async () => {
    show(manualServer(), person(2, { relationship: "request_received" }));
    const [main] = buttons();
    main.focus();
    await press("Terima");
    expect(buttons()[0]).toBe(main);
    expect(document.activeElement).toBe(main);
    expect(main.getAttribute("aria-haspopup")).toBe("menu");
    expect(main.getAttribute("aria-label")).toBe("Teman: Person 2");
  });

  it("asks before unfriending", async () => {
    const server = manualServer();
    show(server, person(2, { relationship: "friends" }));
    await press("Teman");
    await press("Hapus dari teman");
    const dialog = screen!.container.querySelector("dialog")!;
    expect(dialog.open).toBe(true);
    await press("Batal");
    expect([dialog.open, server.disconnect.mock.calls.length]).toEqual([false, 0]);

    await press("Teman");
    await press("Hapus dari teman");
    await press("Hapus dari teman");
    expect(server.disconnect).toHaveBeenCalledWith(2);
    // Stays open while the server is busy, and cannot be pressed twice.
    expect([dialog.open, dialog.querySelectorAll("[aria-disabled=true]").length]).toEqual([true, 2]);
    server.calls[0].answer("none");
    await settle();
    expect([dialog.open, labels()]).toEqual([false, ["Tambah teman"]]);
  });

  it("asks before refusing a request, and leaves the focus on the button that stays", async () => {
    const server = manualServer();
    show(server, person(2, { relationship: "request_received" }));
    expect(screen!.container.querySelector("dialog")).toBeNull();
    const [main, decline] = buttons();
    decline.focus();
    await press("Tolak");
    const dialog = screen!.container.querySelector("dialog")!;
    expect(dialog.textContent).toContain("Tolak permintaan dari Person 2?");
    expect(server.disconnect).not.toHaveBeenCalled();
    [...dialog.querySelectorAll("button")].at(-1)!.click();
    await settle();
    server.calls[0].fail();
    await settle();
    // The request is back, because the server did not hear about it.
    expect([dialog.open, labels(), messages.current.value?.text]).toEqual([false, ["Terima", "Tolak"], "Belum berhasil. Coba lagi sebentar lagi."]);
    await press("Tolak");
    [...dialog.querySelectorAll("button")].at(-1)!.click();
    await settle();
    server.calls[1].answer("none");
    await settle();
    expect([labels(), document.activeElement]).toEqual([["Tambah teman"], main]);
  });
});

describe("RelationshipStore", () => {
  it("trusts the answer of the server over its own guess", async () => {
    const store = new RelationshipStore({ connect: async () => "friends", disconnect: async () => "none" });
    // The other person had sent a request in the meantime.
    expect(await store.change(person(2), "add")).toBe(true);
    expect(store.of(person(2))).toBe("friends");
  });

  it("counts an answer at once, and takes it back when the server refuses", async () => {
    const server = manualServer();
    const counted: (number | "confirmed")[] = [];
    const store = new RelationshipStore(server, { change: (by) => void counted.push(by), confirm: () => void counted.push("confirmed") });
    const request = person(2, { relationship: "request_received" });
    const refused = store.change(request, "decline");
    expect(counted).toEqual([-1]);
    await settle();
    server.calls[0].fail();
    await refused;
    const accepted = store.change(request, "accept");
    await settle();
    server.calls[1].answer("friends");
    await accepted;
    // Ending a friendship has nothing to do with requests.
    const ended = store.change(request, "unfriend");
    await settle();
    server.calls[2].answer("none");
    await ended;
    expect(counted).toEqual([-1, 1, -1, "confirmed"]);
  });

  it("sends quick clicks in order and does not flicker between them", async () => {
    const server = manualServer();
    const store = new RelationshipStore(server);
    const added = store.change(person(2), "add");
    const cancelled = store.change(person(2), "cancel");
    await settle();
    expect(server.calls.map((c) => c.kind)).toEqual(["connect"]);
    server.calls[0].answer("request_sent");
    await added;
    expect(store.of(person(2))).toBe("none");
    await settle();
    server.calls[1].fail();
    expect(await cancelled).toBe(false);
    expect(store.of(person(2))).toBe("request_sent");
  });

  it("learns from fresh answers, but not from ones requested before a change", async () => {
    const store = new RelationshipStore({ connect: async () => "request_sent", disconnect: async () => "none" });
    let answer = (_page: unknown) => {};
    const repository = { suggestions: () => new Promise((done) => { answer = done; }) } as unknown as PeopleRepository;
    const people = learningPeople(repository, store);

    const old = people.suggestions({ cursor: null });
    await store.change(person(2), "add");
    answer({ items: [person(2), person(3)], nextCursor: null });
    await old;
    expect(store.of(person(2))).toBe("request_sent");

    const fresh = people.suggestions({ cursor: null });
    answer({ items: [person(2, { relationship: "friends" })], nextCursor: null });
    await fresh;
    expect(store.of(person(2))).toBe("friends");
  });
});
