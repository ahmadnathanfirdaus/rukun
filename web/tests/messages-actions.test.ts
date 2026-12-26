import { flushSync } from "compose-typescript";
import { afterEach, expect, it, vi } from "vitest";
import { NewGroup } from "../src/presentation/messages/new-group.ts";
import { ThreadView } from "../src/presentation/messages/thread-view.ts";
import { conversation, createMessages, message, pageOf } from "./messages-fakes.ts";
import { renderSignedIn, settle, summary } from "./support.ts";

let screen: ReturnType<typeof renderSignedIn> | null = null;
afterEach(() => screen?.dispose());
const menu = () => [...document.querySelectorAll<HTMLElement>("[role=menuitem]")];

it("a message can be quoted, with the right mouse button and with the button next to it", async () => {
  const { store } = createMessages({ messages: async () => pageOf([message(2, { text: "One\nTwo" }), message(1)]) });
  screen = renderSignedIn(() => ThreadView({ store, conversationId: 7, focusRequest: 0 }));
  await settle();
  await settle();
  const bubble = [...screen.container.querySelectorAll<HTMLElement>("[dir=auto]")].find((b) => b.textContent === "One\nTwo")!;
  bubble.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2 }));
  flushSync();
  expect(menu().map((i) => i.textContent)).toEqual(["Copy text", "Quote"]);
  menu()[1]!.click();
  await settle();
  expect(store.thread(7).draft.value).toBe("> One\n> Two\n");
  expect(document.activeElement?.localName).toBe("textarea");
  const button = [...screen.container.querySelectorAll<HTMLElement>("button[aria-label='Options for this message']")].at(-1)!;
  button.click();
  flushSync();
  expect(menu().map((i) => i.textContent)).toEqual(["Copy text", "Quote"]);
});

it("text that somebody has written already is worth more than a ready question", () => {
  const { store } = createMessages();
  const thread = store.thread(7);
  thread.suggest("Still available?");
  expect(thread.draft.value).toBe("Still available?");
  thread.suggest("Where can I pick it up?");
  expect(thread.draft.value).toBe("Still available?");
});

it("a group chat needs two friends, and opens once it is there", async () => {
  const startGroup = vi.fn(async (_userIds: readonly number[], name: string) => conversation(90, { title: name, isGroup: true, lastMessage: null }));
  const { store } = createMessages({ startGroup });
  const onStarted = vi.fn();
  screen = renderSignedIn(() => NewGroup({ open: true, onClose: () => {}, store, onStarted, findFriends: async () => ({ items: [summary(2), summary(3), summary(4)], nextCursor: null }) }));
  await settle();
  const submit = async () => { document.querySelector("form")!.dispatchEvent(new Event("submit", { cancelable: true })); await settle(); };
  const choose = async (name: string) => {
    if (!document.querySelector("[role=option]")) document.querySelector<HTMLElement>("form [aria-haspopup]")!.click();
    await settle(20);
    [...document.querySelectorAll<HTMLElement>("[role=option]")].find((o) => o.textContent!.includes(name))!.click();
    flushSync();
  };
  await choose("Person 2");
  await submit();
  expect([startGroup.mock.calls.length, document.body.textContent!.includes("Choose at least 2 friends.")]).toEqual([0, true]);
  await choose("Person 4");
  await submit();
  expect([startGroup.mock.lastCall, onStarted.mock.lastCall]).toEqual([[[2, 4], ""], [90]]);
});
