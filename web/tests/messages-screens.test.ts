import { flushSync, mutableStateOf } from "compose-typescript";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ChatArea } from "../src/presentation/messages/chat-area.ts";
import { ChatWindows } from "../src/presentation/messages/chat-windows.ts";
import { Contacts } from "../src/presentation/messages/contacts.ts";
import { MessagesButton } from "../src/presentation/messages/messages-button.ts";
import { MessagesPanel } from "../src/presentation/messages/messages-panel.ts";
import { MessagesScreen } from "../src/presentation/messages/messages-screen.ts";
import { messages } from "../src/presentation/shell/locals.ts";
import { ME, conversation, createMessages, message, pageOf } from "./messages-fakes.ts";
import { renderSignedIn, settle } from "./support.ts";

let screen: ReturnType<typeof renderSignedIn> | null = null;
let isPhone = false;
class IdleObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
beforeEach(() => {
  isPhone = false;
  vi.stubGlobal("matchMedia", () => ({ matches: isPhone }));
  vi.stubGlobal("IntersectionObserver", IdleObserver);
  vi.stubGlobal("ResizeObserver", IdleObserver);
});
afterEach(() => {
  screen?.dispose();
  screen = null;
  vi.unstubAllGlobals();
});
const find = <E extends HTMLElement>(selector: string) => screen!.container.querySelector<E>(selector)!;
const all = (selector: string) => [...screen!.container.querySelectorAll<HTMLElement>(selector)];
const named = (label: string) => find(`[aria-label="${label}"]`);
const press = (el: Element, key: string, more: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...more });
  el.dispatchEvent(event);
  flushSync();
  return event;
};
const Dock = (setup: ReturnType<typeof createMessages>) => ChatArea(setup.dock, () => ChatWindows(setup));
const type = (field: HTMLTextAreaElement, text: string) => {
  field.value = text;
  field.dispatchEvent(new Event("input", { bubbles: true }));
};

const noFriends = async () => ({ items: [], nextCursor: null });

describe("MessagesMenu", () => {
  const render = async () => {
    const setup = createMessages({ conversations: async () => pageOf([conversation(7, { unreadCount: 2 }), conversation(5)]) }, { messages: 1 });
    setup.counts.connectionChanged(true);
    const isOpen = mutableStateOf(false);
    screen = renderSignedIn(() => {
      MessagesButton({ ...setup, isOpen, preload: async () => {} }, () => MessagesPanel({ ...setup, popup: isOpen }));
      Dock(setup);
    });
    await settle();
    return setup;
  };
  it("names the unread count, moves through the rows with the arrow keys, and returns the focus on Escape", async () => {
    await render();
    const button = named("Obrolan, 1 belum dibaca");
    button.click();
    await settle();
    await settle();
    const panel = find("[role=dialog]");
    const rows = all("[data-popup-row]");
    // The focus is in the panel, but not on a row yet.
    const start = document.activeElement!;
    expect([panel.contains(start), rows.includes(start as HTMLElement), rows.length, button.getAttribute("aria-expanded")]).toEqual([true, false, 3, "true"]);
    press(start, "ArrowDown");
    expect(document.activeElement).toBe(rows[0]);
    press(rows[0], "ArrowUp");
    expect(document.activeElement).toBe(rows[2]);
    press(rows[2], "Home");
    expect(document.activeElement).toBe(rows[0]);
    press(rows[0], "Escape");
    expect([find("[role=dialog]"), document.activeElement]).toEqual([null, button]);
  });
  it("closes on a click elsewhere, and opens a window for the chosen chat", async () => {
    const { dock } = await render();
    const button = named("Obrolan, 1 belum dibaca");
    button.click();
    await settle();
    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    flushSync();
    expect(find("[role=dialog]")).toBeNull();
    button.click();
    await settle();
    all("[data-popup-row]")[1].click();
    await settle();
    expect([find("[role=dialog]"), dock.chats.value.map((c) => c.conversationId)]).toEqual([null, [5]]);
  });
});

describe("ChatDock", () => {
  const render = async (setup = createMessages(), url = "/") => {
    screen = renderSignedIn(() => Dock(setup), url);
    await settle();
    return setup;
  };
  it("sends with Enter but not with Shift+Enter, and offers a retry after a failure", async () => {
    const { dock, repository } = await render();
    dock.open(7);
    await settle();
    await settle();
    const field = find<HTMLTextAreaElement>("textarea");
    expect(document.activeElement).toBe(field);
    type(field, "Hello");
    expect(press(field, "Enter", { shiftKey: true }).defaultPrevented).toBe(false);
    expect(repository.send).not.toHaveBeenCalled();
    repository.send.mockRejectedValueOnce(new Error("cut off"));
    press(field, "Enter");
    expect([field.value, find("[role=log]").textContent]).toEqual(["", expect.stringContaining("HelloMengirim")]);
    await settle();
    expect(find("[role=log]").textContent).toContain("Tidak terkirim.");
    all("button").find((b) => b.textContent === "Kirim ulang")!.click();
    await settle();
    expect(find("[role=log]").textContent).toContain("Terkirim");
    expect(all("[role=log] [dir=auto]").filter((b) => b.textContent === "Hello")).toHaveLength(1);
  });
  it("keeps three windows, minimizes without losing the draft, and marks as read only what is shown", async () => {
    const { dock, emit, repository } = await render();
    for (const id of [4, 5, 6, 7]) dock.show(id);
    await settle();
    await settle();
    expect(dock.chats.value.map((c) => c.conversationId)).toEqual([7, 6, 5]);
    type(find("textarea"), "not finished");
    named("Kecilkan").click();
    await settle();
    emit({ type: "message.new", message: message(200) });
    await settle();
    expect(repository.markRead).not.toHaveBeenCalled();
    named("Buka obrolan dengan Person 7").click();
    await settle();
    expect([find<HTMLTextAreaElement>("textarea").value, repository.markRead.mock.calls]).toEqual(["not finished", [[7]]]);
    press(find("textarea"), "Escape");
    expect(dock.chats.value.map((c) => c.conversationId)).toEqual([6, 5]);
  });
  it("goes to the full page on phones, and says so when a chat cannot be started", async () => {
    isPhone = true;
    const { dock, repository } = await render();
    const navigate = vi.spyOn(screen!.router, "navigate").mockImplementation(() => undefined);
    await dock.openWith(7);
    await settle();
    expect([navigate.mock.calls, dock.chats.value]).toEqual([[["/messages/7"]], []]);
    repository.startWith.mockRejectedValueOnce(new Error("cut off"));
    await dock.openWith(8);
    await settle();
    expect(messages.current.value?.text).toBe("Belum berhasil. Coba lagi sebentar lagi.");
  });
  it("leaves rows alone that did not change", async () => {
    const { dock, emit } = await render();
    dock.open(7);
    await settle();
    await settle();
    // Every drawn row formats its full date once. The third one loses its place as the last of its group.
    const formatter = vi.spyOn(Intl, "DateTimeFormat");
    emit({ type: "message.new", message: message(201) });
    await settle();
    const drawn = formatter.mock.calls.filter(([, options]) => options?.dateStyle === "full").length;
    formatter.mockRestore();
    expect([all("[role=log] [dir=auto]").length, drawn]).toEqual([4, 2]);
  });
});

describe("ContactList", () => {
  it("shows who is online and opens a chat on click", async () => {
    const setup = createMessages();
    screen = renderSignedIn(() => Contacts(setup));
    await settle();
    setup.emit({ type: "presence", userId: 3, isOnline: true });
    flushSync();
    expect(all("li button").map((b) => b.getAttribute("aria-label"))).toEqual(["Person 3, sedang aktif", "Person 2"]);
    named("Person 2").click();
    await settle();
    expect([setup.repository.startWith.mock.calls, setup.dock.request.value]).toEqual([[[2]], { type: "open", conversationId: 2 }]);
  });
});

describe("messages page", () => {
  it("shows the list with the open conversation, and names the people typing in a group", async () => {
    const people = [conversation(7).others[0], conversation(8).others[0]];
    const group = conversation(7, { isGroup: true, title: "Family", others: people, lastMessage: message(8, { senderId: 8 }) });
    const setup = createMessages({
      conversations: async () => pageOf([group, conversation(5)]),
      conversation: async () => group,
      messages: async () => pageOf([message(8, { senderId: 8 }), message(2, { senderId: 7 }), message(1, { senderId: ME })]),
    });
    screen = renderSignedIn(() => MessagesScreen({ store: setup.store, conversationId: 7, findFriends: noFriends }), "/messages/7");
    await settle();
    await settle();
    expect(all("a[href^='/messages/']").map((a) => a.getAttribute("href"))).toEqual(["/messages/7", "/messages/5"]);
    expect([find("h1").textContent, find("h2").textContent]).toEqual(["Obrolan", "Family3 peserta"]);
    setup.emit({ type: "message.typing", conversationId: 7, userId: 8 });
    flushSync();
    expect(find("[role=log]").textContent).toContain("Person 8 sedang mengetik…");
  });
  it("hides a chat by swiping, or from its menu, and brings it back on request", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} })); // no animations
    const setup = createMessages({ conversations: async () => pageOf([conversation(7), conversation(5, { unreadCount: 1 })]) });
    screen = renderSignedIn(() => MessagesScreen({ store: setup.store, conversationId: null, findFriends: noFriends }), "/messages");
    await settle();
    await settle();
    const links = () => all("a[href^='/messages/']").map((a) => a.getAttribute("href"));
    named("Pilihan untuk obrolan dengan Person 5").click();
    await settle();
    expect(all("[role=menuitem]").map((i) => i.textContent)).toEqual(["Tandai sudah dibaca", "Sembunyikan obrolan"]);
    all("[role=menuitem]")[1].click();
    await vi.waitFor(() => expect(links()).toEqual(["/messages/7"]));
    expect([messages.current.value?.text, setup.repository.setHidden.mock.lastCall]).toEqual(["Obrolan disembunyikan sampai ada pesan baru.", [5, true]]);
    messages.current.value!.action!.onClick();
    await settle();
    expect([links(), setup.repository.setHidden.mock.lastCall]).toEqual([["/messages/7", "/messages/5"], [5, false]]);

    const row = all("a[href='/messages/7']")[0];
    Object.defineProperty(row.closest("[data-k-swipe]")!, "offsetWidth", { value: 300 });
    const pointer = (target: EventTarget, type: string, clientX: number) => target.dispatchEvent(
      Object.assign(new Event(type, { bubbles: true, cancelable: true }), { button: 0, pointerId: 1, isPrimary: true, pointerType: "touch", clientX, clientY: 5 }),
    );
    pointer(row, "pointerdown", 280);
    for (const x of [250, 200, 100]) pointer(window, "pointermove", x);
    pointer(window, "pointerup", 100);
    await vi.waitFor(() => expect(links()).toEqual(["/messages/5"]));
  });
  it("explains a conversation that does not exist, and an empty list", async () => {
    const setup = createMessages({ conversation: async () => null, conversations: async () => pageOf([]) });
    screen = renderSignedIn(() => MessagesScreen({ store: setup.store, conversationId: 99, findFriends: noFriends }), "/messages/99");
    await settle();
    await settle();
    expect(screen.container.textContent).toContain("Obrolan tidak ditemukan");
    expect(screen.container.textContent).toContain("Belum ada obrolan");
  });
});
