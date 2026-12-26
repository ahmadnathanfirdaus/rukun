import type { Message } from "rukun-contract";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FakePage } from "compose-typescript/lazy/testing";
import { ThreadView } from "../src/presentation/messages/thread-view.ts";
import { ME, conversation, createMessages, message, pageOf } from "./messages-fakes.ts";
import { renderSignedIn, settle } from "./support.ts";

const SCREEN = 400;
const PAGE_SIZE = 30;
let page: FakePage;
let screen: ReturnType<typeof renderSignedIn>;
beforeEach(() => {
  page = new FakePage();
  page.screen = SCREEN;
  page.heightOf = (el) => (el.textContent!.includes("Message") ? 50 : 40);
  // The page belongs to renderSignedIn() here, so the log is looked up in the whole document.
  Object.defineProperty(page, "scroller", { get: () => document.querySelector("[role=log]") });
  Object.defineProperty(page, "list", { get: () => document.querySelector("[role=log] > [role=list]") });
});
afterEach(() => {
  screen.dispose();
  page.close();
});

/** Lets the list measure, and scrolling come to rest. */
const rest = async () => {
  await settle(160);
  page.frame();
  await settle(20);
  page.frame();
};
const open = async (count: number, unreadCount = 0) => {
  const all: Message[] = Array.from({ length: count }, (_, i) => message(i + 1, { senderId: i % 3 ? 7 : ME }));
  const setup = createMessages({
    conversation: async () => conversation(7, { unreadCount }),
    messages: async (_id, cursor) => {
      const end = cursor ? Number(cursor) : count;
      const from = Math.max(0, end - PAGE_SIZE);
      return pageOf(all.slice(from, end).reverse(), from ? String(from) : null);
    },
  });
  screen = renderSignedIn(() => ThreadView({ store: setup.store, conversationId: 7, focusRequest: 0 }));
  await settle();
  await rest();
  return setup;
};
const find = (text: string) => page.items.find((el) => el.textContent!.endsWith(text));
const topOf = (text: string) => find(text)!.getBoundingClientRect().top;
const button = (text: string) => [...document.querySelectorAll("button")].find((b) => b.textContent === text || b.getAttribute("aria-label") === text);

describe("message log", () => {
  it("starts at the end, marks what was new, and only keeps a part of the messages on the page", async () => {
    const { repository } = await open(90, 2);
    expect(find("Message 90")!.getBoundingClientRect().bottom).toBe(SCREEN);
    expect(repository.markRead.mock.calls).toEqual([[7]]);
    const texts = page.items.map((el) => el.textContent!);
    expect(texts.findIndex((t) => t === "New messages")).toBe(texts.findIndex((t) => t.endsWith("Message 89")) - 1);
    page.scrollBy(-3000);
    await rest();
    page.scrollBy(-3000);
    await rest();
    expect(page.items.length).toBeLessThan(40);
    expect([find("Message 90"), page.blank()]).toEqual([undefined, 0]);
  });

  it("stays where the reader is while new messages arrive, which are not read before they were seen", async () => {
    const { emit, repository } = await open(40);
    page.scrollBy(-300);
    await rest();
    const before = topOf("Message 32");
    expect(button("To the latest message")).toBeDefined();
    emit({ type: "message.new", message: message(41, { senderId: 7 }) });
    await rest();
    expect([topOf("Message 32"), Boolean(button("1 new message")), repository.markRead.mock.calls.length]).toEqual([before, true, 0]);
    page.scrollTo(100_000);
    await rest();
    expect([button("1 new message"), repository.markRead.mock.calls.length]).toEqual([undefined, 1]);
    // Now at the end, so the next one is followed and seen at once.
    emit({ type: "message.new", message: message(42, { senderId: 7 }) });
    await rest();
    expect([find("Message 42")!.getBoundingClientRect().bottom, repository.markRead.mock.calls.length]).toEqual([SCREEN, 2]);
  });

  it("goes to the end for an own message, wherever the reader is", async () => {
    const { store } = await open(40);
    page.scrollBy(-600);
    await rest();
    store.thread(7).write("Message from me");
    await rest();
    // The line below it tells that it was sent.
    expect(find("Message from meSent")!.getBoundingClientRect().bottom).toBe(SCREEN);
  });

  it("loads older pages ahead of the reader without moving what is on the screen", async () => {
    const { repository } = await open(90);
    for (let i = 0; i < 12 && page.position > 0; i++) {
      page.scrollBy(-250);
      // Without the initials in front, which come and go with a picture that cannot be loaded.
      const shown = page.items.find((el) => el.textContent!.includes("Message") && el.getBoundingClientRect().top >= 0)!.textContent!.match(/Message \d+.*/)![0];
      const before = topOf(shown);
      await rest();
      expect(Math.abs(topOf(shown) - before)).toBeLessThan(1);
    }
    expect(repository.messages.mock.calls.map(([, cursor]) => cursor)).toEqual([null, "60", "30"]);
  });
});
