import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Message } from "rukun-contract";
import { createDraftStorage } from "../src/data/messages/draft-storage.ts";
import { attachmentKind } from "../src/domain/messages/attachment-rules.ts";
import { chatMessageOf, firstUnreadId, isEchoOf, mergeLatest, type ChatMessage } from "../src/domain/messages/message-log.ts";
import { toLogItems } from "../src/domain/messages/log-items.ts";
import { buildRows } from "../src/domain/messages/thread-rows.ts";
import { nextVoiceKey } from "../src/domain/messages/voice-order.ts";
import { AttachmentError } from "../src/presentation/messages/attachments/attachment-error.ts";
import { formatSectionTime } from "../src/presentation/messages/section-time.ts";
import { ME, conversation, createMessages, memoryDrafts, message, pageOf, uploaded, type MessageFakes } from "./messages-fakes.ts";

beforeEach(() => void vi.useFakeTimers({ now: Date.now() }));
afterEach(() => void vi.useRealTimers());
const settled = () => vi.advanceTimersByTimeAsync(0);
const view = (...messages: Message[]): ChatMessage[] => messages.map((m) => chatMessageOf(m));
const texts = (log: ChatMessage[]) => log.map((m) => m.text);
const ids = (log: ChatMessage[]) => log.map((m) => m.id);
const mine = (id: number, text: string) => message(id, { senderId: ME, text });

describe("message log", () => {
  const written = (more: Partial<ChatMessage> = {}): ChatMessage => ({
    key: "new1", id: null, senderId: ME, text: "ok", media: null, createdAt: new Date().toISOString(), isRead: false, state: "sending", after: 0, ...more,
  });
  const picture = (id: number | null) => ({ ...uploaded(1), id });

  it("recognizes the server's copy of a message that is being sent", () => {
    expect(isEchoOf(written(), mine(4, "ok"))).toBe(true);
    // Older than what was already there when it was written.
    expect(isEchoOf(written({ after: 5 }), mine(4, "ok"))).toBe(false);
    expect(isEchoOf(written(), message(4, { text: "ok" }))).toBe(false);
  });
  it("tells pictures without words apart by their file", () => {
    const echo = mine(4, "");
    const withFile = { ...echo, media: uploaded(9) };
    expect(isEchoOf(written({ text: "", media: picture(9) }), withFile)).toBe(true);
    expect(isEchoOf(written({ text: "", media: picture(8) }), withFile)).toBe(false);
    // Still on its way, so it cannot be this one, and neither can a message without a file.
    expect(isEchoOf(written({ text: "", media: picture(null) }), withFile)).toBe(false);
    expect(isEchoOf(written({ text: "", media: picture(null) }), echo)).toBe(false);
  });
  it("shows pictures that were never uploaded", () => {
    expect(chatMessageOf(message(1, { mediaUrl: "/media/generated/photo/1.svg" })).media).toMatchObject({ kind: "image", id: null, url: "/media/generated/photo/1.svg" });
  });

  it("adds a newer page to what is there, and keeps older pages, their cursor, and what did not change", () => {
    const known = [message(3, { isRead: true }), message(2), message(1)];
    const merged = mergeLatest(pageOf([message(4), message(3)], "c3"), { messages: known, olderCursor: "c1", completeUntil: 3 });
    expect([merged.items.map((m) => m.id), merged.nextCursor]).toEqual([[4, 3, 2, 1], "c1"]);
    // Read stays read, also when an older answer arrives late.
    expect(merged.items[1]).toBe(known[0]);
  });
  it("starts over instead of showing a hole", () => {
    const merged = mergeLatest(pageOf([message(41), message(40)], "c40"), { messages: [message(42), message(2)], olderCursor: "c1", completeUntil: 2 });
    expect([merged.items.map((m) => m.id), merged.nextCursor]).toEqual([[41, 40, 42], "c40"]);
  });
});

describe("attachments and voice messages", () => {
  it("knows how to show a file, also when the browser does not know its type", () => {
    const kinds = [["a.HEIC", ""], ["a.jpg", "image/jpeg"], ["a.mkv", ""], ["a.mov", "video/quicktime"], ["a.m4a", "audio/mp4"], ["a.pdf", "application/pdf"], ["a", ""]]
      .map(([name, type]) => attachmentKind({ name, type }));
    expect(kinds).toEqual(["image", "image", "video", "video", "audio", "file", "file"]);
  });
  it("goes on with the next voice message of the same person only", () => {
    const voice = (id: number, senderId = 2) => message(id, { senderId, media: uploaded(id, { kind: "audio" }) });
    const log = view(voice(1), voice(2), message(3), voice(4), voice(5, ME));
    expect(["m1", "m2", "m3", "m4", "m5", "m9"].map((key) => nextVoiceKey(log, key))).toEqual(["m2", null, "m4", null, null, null]);
  });
  it("keeps drafts per person and conversation, and works without storage", () => {
    let user = 1;
    const drafts = createDraftStorage(() => user);
    drafts.save(7, "Hello");
    expect([drafts.load(7), drafts.load(8)]).toEqual(["Hello", ""]);
    user = 2;
    expect(drafts.load(7)).toBe("");
    user = 1;
    drafts.save(7, "");
    expect(drafts.load(7)).toBe("");
    vi.stubGlobal("sessionStorage", undefined);
    drafts.save(7, "Hello");
    expect(drafts.load(7)).toBe("");
    vi.unstubAllGlobals();
  });
});

describe("thread rows", () => {
  const at = (minutes: number) => new Date(new Date(2025, 4, 12, 9).getTime() + minutes * 60_000).toISOString();
  it("groups by sender and time, and separates days and long pauses", () => {
    const log = view(
      message(1, { createdAt: at(0) }), message(2, { createdAt: at(2) }), message(3, { createdAt: at(20) }),
      message(4, { createdAt: at(21), senderId: ME }), message(5, { createdAt: at(120) }), message(6, { createdAt: at(24 * 60) }),
    );
    const rows = buildRows(log, ME);
    expect(rows.map((r) => r.section)).toEqual(["day", null, null, null, "time", "day"]);
    expect(rows.map((r) => [r.isFirst, r.isLast])).toEqual([[true, false], [false, true], [true, true], [true, true], [true, true], [true, true]]);
  });
  it("marks the last read and the last sent message after the latest answer", () => {
    const log = view(mine(1, "a"), message(2), { ...mine(3, "b"), isRead: true }, mine(4, "c"), mine(5, "d"));
    expect(buildRows(log, ME).map((r) => r.receipt)).toEqual([null, null, "read", null, "sent"]);
  });
  it("gives dates and names lines of their own, so an older page never changes the height of a message", () => {
    const sent = (id: number, minutes: number, senderId = 2) => message(id, { senderId, createdAt: at(minutes) });
    const linesOf = (...messages: Message[]) => toLogItems(buildRows(view(...messages), ME), { isGroup: true, unreadFrom: null }).map((i) => i.key);
    const newest = [sent(5, 60), sent(6, 61), sent(7, 62, ME)];
    expect(linesOf(...newest)).toEqual(["section:m5", "sender:m5", "m5", "m6", "m7"]);
    // The same day and the same person: both lines move up, and what the reader sees keeps its key.
    expect(linesOf(sent(4, 59), ...newest)).toEqual(["section:m4", "sender:m4", "m4", "m5", "m6", "m7"]);
  });
  it("draws the line for new messages above the first one of someone else", () => {
    const messages = [message(1), message(2), mine(3, "a"), message(4), message(5)];
    expect([1, 2, 3, 9].map((count) => firstUnreadId(messages, ME, count))).toEqual([5, 4, 2, 1]);
    expect(firstUnreadId([mine(3, "a")], ME, 1)).toBeNull();
    const keys = toLogItems(buildRows(view(...messages), ME), { isGroup: false, unreadFrom: 4 }).map((i) => i.key);
    expect(keys.slice(-3)).toEqual(["unread", "m4", "m5"]);
  });
  it("writes times the way people say them", () => {
    const now = new Date(2025, 4, 12, 18).getTime();
    const said = (at: Date, locale = "en", withDay = true) => formatSectionTime(at.toISOString(), locale, withDay, now).replace(/\s/g, " ");
    expect(said(new Date(2025, 4, 12, 9, 5))).toBe("Today 9:05 AM");
    expect(said(new Date(2025, 4, 11, 23, 5))).toBe("Yesterday 11:05 PM");
    expect(said(new Date(2025, 4, 8, 9, 5))).toBe("Thursday 9:05 AM");
    expect(said(new Date(2024, 4, 8, 9, 5))).toBe("May 8, 2024 9:05 AM");
    expect(said(new Date(2025, 4, 12, 9, 5), "en", false)).toBe("9:05 AM");
    expect(said(new Date(2025, 4, 12, 9, 5), "id", false)).toBe("09.05");
  });
});

describe("ChatThread", () => {
  const open = async (setup: ReturnType<typeof createMessages>) => {
    const thread = setup.store.thread(7);
    const close = thread.open();
    await settled();
    return { thread, close };
  };

  it("shows an own message at once and does not repeat it when echo and answer arrive, in either order", async () => {
    const setup = createMessages();
    const { thread } = await open(setup);
    let answer!: (m: ReturnType<typeof message>) => void;
    setup.repository.send.mockImplementationOnce(() => new Promise((done) => { answer = done; }));
    thread.edit(" Hello ");
    thread.submit();
    expect([thread.draft.value, thread.log.value.at(-1)!.state, thread.log.value.at(-1)!.text]).toEqual(["", "sending", "Hello"]);
    const { key } = thread.log.value.at(-1)!;
    await settled();
    setup.emit({ type: "message.new", message: mine(50, "Hello") });
    expect(thread.log.value.at(-1)).toMatchObject({ key, id: 50, state: "sent" });
    answer(mine(50, "Hello"));
    await settled();
    thread.write("Again");
    await settled();
    setup.emit({ type: "message.new", message: mine(100, "Again") });
    expect(ids(thread.log.value)).toEqual([1, 2, 3, 50, 100]);
  });

  it("sends one after the other, and keeps a failed message until it is sent again or deleted", async () => {
    const setup = createMessages();
    const { thread } = await open(setup);
    setup.repository.send.mockRejectedValueOnce(new Error("cut off"));
    thread.write("one");
    thread.write("two");
    await settled();
    expect(setup.repository.send.mock.calls.map(([, m]) => m.text)).toEqual(["one", "two"]);
    const failed = thread.log.value.at(-1)!;
    expect([failed.text, failed.state]).toEqual(["one", "failed"]);
    thread.resend(failed.key);
    expect(thread.log.value.at(-1)!.state).toBe("sending");
    await settled();
    expect(texts(thread.log.value).slice(-2)).toEqual(["two", "one"]);
    expect(thread.log.value.every((m) => m.state === "sent")).toBe(true);

    setup.repository.send.mockRejectedValueOnce(new Error("cut off"));
    thread.write("three");
    await settled();
    thread.discard(thread.log.value.at(-1)!.key);
    expect(texts(thread.log.value)).not.toContain("three");
  });

  it("believes the echo when only the answer got lost", async () => {
    const setup = createMessages();
    const { thread } = await open(setup);
    setup.repository.send.mockRejectedValueOnce(new Error("timed out"));
    thread.write("Hello");
    await settled();
    setup.emit({ type: "message.new", message: mine(50, "Hello") });
    expect(thread.log.value.at(-1)).toMatchObject({ id: 50, state: "sent" });
  });

  it("sends again under the same key, so a lost answer never makes a copy", async () => {
    const setup = createMessages();
    const { thread } = await open(setup);
    setup.repository.send.mockRejectedValueOnce(new Error("timed out"));
    thread.write("Hello");
    thread.write("Hello");
    await settled();
    thread.resend(thread.log.value.at(-1)!.key);
    await settled();
    const [first, second, again] = setup.repository.send.mock.calls.map(([, m]) => m.clientKey);
    expect(first).toMatch(/^[0-9a-f]{32}$/);
    expect([again === first, second === first]).toEqual([true, false]);
  });

  it("keeps what is being written over a reload, until it is sent", async () => {
    const drafts = memoryDrafts();
    const { thread } = await open(createMessages({}, {}, { drafts }));
    thread.edit("Not finished");
    const { thread: afterReload } = await open(createMessages({}, {}, { drafts }));
    expect(afterReload.draft.value).toBe("Not finished");
    afterReload.submit();
    expect(createMessages({}, {}, { drafts }).store.thread(7).draft.value).toBe("");
  });

  it("loads older pages in front and can repeat one that failed", async () => {
    const pages = vi.fn(async (_id: number, cursor: string | null) =>
      cursor ? pageOf([message(2), message(1)]) : pageOf([message(4), message(3)], "c"));
    const { thread } = await open(createMessages({ messages: pages }));
    pages.mockRejectedValueOnce(new Error("cut off"));
    thread.pager.loadMore();
    await settled();
    expect(thread.pager.appendState.status).toBe("error");
    thread.pager.retry();
    await settled();
    expect([ids(thread.log.value), thread.pager.hasMore, thread.status]).toEqual([[1, 2, 3, 4], false, "ready"]);
  });

  it("shows typing until a message arrives or nothing more is heard", async () => {
    const setup = createMessages();
    const { thread } = await open(setup);
    const type = (userId: number) => setup.emit({ type: "message.typing", conversationId: 7, userId });
    type(ME);
    expect(thread.typing.value).toEqual([]);
    type(2);
    await vi.advanceTimersByTimeAsync(4000);
    type(2);
    await vi.advanceTimersByTimeAsync(4000);
    expect(thread.typing.value).toEqual([2]);
    await vi.advanceTimersByTimeAsync(3000);
    expect(thread.typing.value).toEqual([]);
    type(2);
    setup.emit({ type: "message.new", message: message(8) });
    expect(thread.typing.value).toEqual([]);
  });

  it("tells others about typing at most every three seconds", async () => {
    const setup = createMessages();
    const { thread } = await open(setup);
    for (const text of ["H", "Ha", "Hal"]) thread.edit(text);
    expect(setup.sent).toEqual([{ type: "message.typing", conversationId: 7 }]);
    await vi.advanceTimersByTimeAsync(3000);
    thread.edit("Hello");
    thread.edit("");
    expect(setup.sent).toHaveLength(2);
  });

  it("fetches what it missed after a reconnect, without leaving a hole", async () => {
    const setup = createMessages();
    setup.store.connectionChanged(true);
    const { thread, close } = await open(setup);
    const reconnect = async () => {
      setup.store.connectionChanged(false);
      setup.store.connectionChanged(true);
      await settled();
    };
    setup.repository.messages.mockResolvedValueOnce(pageOf([message(5), message(4), message(3)], "c3"));
    await reconnect();
    expect([ids(thread.log.value), thread.pager.hasMore]).toEqual([[1, 2, 3, 4, 5], false]);

    // Too much was missed for one page, and something new arrives while that page is on its way.
    setup.repository.messages.mockResolvedValueOnce(pageOf([message(41), message(40)], "c40"));
    const again = reconnect();
    setup.emit({ type: "message.new", message: message(42) });
    await again;
    expect(ids(thread.log.value)).toEqual([40, 41, 42]);
    thread.pager.loadMore();
    expect(setup.repository.messages.mock.lastCall![1]).toBe("c40");
    await settled();

    // Nobody is looking any more, so it waits until the chat is opened again.
    close();
    const calls = setup.repository.messages.mock.calls.length;
    await reconnect();
    expect(setup.repository.messages).toHaveBeenCalledTimes(calls);
    thread.open();
    expect(setup.repository.messages).toHaveBeenCalledTimes(calls + 1);
  });

  it("tells a missing conversation apart from a failure", async () => {
    const { store } = createMessages({ conversation: async () => null });
    store.thread(99).open();
    await settled();
    expect(store.thread(99).status).toBe("missing");
    const broken = createMessages({ messages: async () => { throw new Error("cut off"); } });
    broken.store.thread(7).open();
    await settled();
    expect(broken.store.thread(7).status).toBe("error");
  });
});

describe("sending files", () => {
  const file = (name: string, type: string, size = 4) => new File(["x".repeat(size)], name, { type });
  const photo = () => file("a.jpg", "image/jpeg");
  const picked = (...files: File[]) => ({ files, rejected: [] });
  const start = async (repository = {}, fakes: MessageFakes = {}) => {
    const setup = createMessages(repository, {}, fakes);
    const thread = setup.store.thread(7);
    thread.open();
    await settled();
    return { ...setup, thread, last: () => thread.log.value.at(-1)! };
  };
  let created: string[], revoked: string[];
  beforeEach(() => {
    [created, revoked] = [[], []];
    vi.spyOn(URL, "createObjectURL").mockImplementation(() => created[created.push(`blob:${created.length + 1}`) - 1]);
    vi.spyOn(URL, "revokeObjectURL").mockImplementation((url) => void revoked.push(url));
  });
  afterEach(() => void vi.restoreAllMocks());

  it("shows a picture at once, and uploads it once, also when sending the message has to be repeated", async () => {
    const { thread, repository, upload, tools, last } = await start();
    repository.send.mockRejectedValueOnce(new Error("cut off"));
    thread.attachments.add(picked(photo()));
    thread.attachments.chooseQuality("small");
    thread.submit();
    expect([last().media?.url, last().state, thread.attachments.items.value]).toEqual(["blob:1", "sending", []]);
    await settled();
    expect([last().state, revoked]).toEqual(["failed", []]);
    expect(tools.preparePicture.mock.calls[0][1]).toBe("small");
    repository.send.mockResolvedValueOnce(message(60, { senderId: ME, text: "", media: uploaded(9) }));
    thread.resend(last().key);
    await settled();
    expect(upload).toHaveBeenCalledTimes(1);
    expect(repository.send).toHaveBeenLastCalledWith(7, { text: "", mediaId: 9, clientKey: expect.any(String) });
    expect([last().media?.url, last().state, revoked]).toEqual(["/media/uploads/9", "sent", ["blob:1"]]);
  });

  it("sends the poster of a video first, and tells the server what the browser measured", async () => {
    const poster = file("poster.jpg", "image/jpeg");
    const { thread, upload, last } = await start({}, {
      tools: { readDetails: async () => ({ width: 640, height: 480, durationMs: 3000, poster }) },
      upload: async (f) => uploaded(f === poster ? 20 : 21),
    });
    thread.attachments.add(picked(file("a.mp4", "video/mp4")));
    await settled();
    thread.submit();
    expect(last().media).toMatchObject({ kind: "video", durationMs: 3000, posterUrl: "blob:2" });
    await settled();
    expect(upload.mock.calls.map(([f, completion]) => [f.name, completion])).toEqual([
      ["poster.jpg", {}], ["a.mp4", { durationMs: 3000, width: 640, height: 480, posterMediaId: 20 }],
    ]);
  });

  it("sends a recording with its waveform", async () => {
    const { thread, repository, upload } = await start();
    thread.sendVoice({ file: file("voice-message.m4a", "audio/mp4"), durationMs: 4200, waveform: [0.5, 1] });
    await settled();
    expect(upload.mock.calls[0][1]).toEqual({ durationMs: 4200, waveform: [0.5, 1] });
    expect(repository.send.mock.calls[0][1]).toMatchObject({ text: "", mediaId: 9 });
  });

  it("makes one message per file, in order, with the words at the last one, and does not hold up other words", async () => {
    let finishFirst!: () => void;
    let nextId = 30;
    const { thread, repository } = await start({}, {
      upload: (f) => new Promise((done) => {
        const finish = () => done(uploaded(nextId++, { fileName: f.name }));
        if (f.name === "1.pdf") finishFirst = finish;
        else finish();
      }),
    });
    thread.attachments.add(picked(file("1.pdf", "application/pdf"), file("2.pdf", "application/pdf")));
    thread.edit("Both of them");
    thread.submit();
    thread.write("Meanwhile");
    await settled();
    expect(repository.send.mock.calls.map(([, m]) => m.text)).toEqual(["Meanwhile"]);
    finishFirst();
    await settled();
    expect(repository.send.mock.calls.map(([, m]) => [m.text, m.mediaId])).toEqual([["Meanwhile", undefined], ["", 31], ["Both of them", 30]]);
  });

  it("can be paused and cancelled, and then gives the words back", async () => {
    let signal!: AbortSignal;
    const { thread, last, upload } = await start({}, {
      upload: (_f, _c, options) => new Promise((_done, fail) => {
        ({ signal } = options);
        options.onProgress(2);
        signal.addEventListener("abort", () => fail(signal.reason));
      }),
    });
    thread.attachments.add(picked(photo()));
    thread.edit("Look at this");
    thread.submit();
    await settled();
    const { key } = last();
    const transfer = thread.transferOf(key)!;
    expect([transfer.upload?.status, transfer.upload?.sentBytes]).toEqual(["uploading", 2]);
    transfer.upload!.pause();
    await settled();
    expect([signal.aborted, last().state]).toEqual([true, "sending"]);
    transfer.upload!.resume();
    await settled();
    expect(upload).toHaveBeenCalledTimes(2);
    thread.discard(key);
    await settled();
    expect([signal.aborted, thread.log.value.some((m) => m.key === key), thread.draft.value, revoked]).toEqual([true, false, "Look at this", ["blob:1"]]);
  });

  it("goes on with a failed upload, but not when the file itself is the problem", async () => {
    const { thread, upload, last, tools } = await start();
    upload.mockRejectedValueOnce(new Error("cut off"));
    thread.attachments.add(picked(photo()));
    thread.submit();
    await settled();
    expect([last().state, thread.transferOf(last().key)!.problem]).toEqual(["failed", null]);
    thread.resend(last().key);
    await settled();
    expect(last().state).toBe("sent");

    tools.preparePicture.mockRejectedValueOnce(new AttachmentError("unreadable"));
    thread.attachments.add(picked(photo()));
    thread.submit();
    await settled();
    expect([last().state, thread.transferOf(last().key)!.problem]).toEqual(["failed", "unreadable"]);
    upload.mockRejectedValueOnce(Object.assign(new Error("full"), { status: 413 }));
    thread.attachments.add(picked(photo()));
    thread.submit();
    await settled();
    expect(thread.transferOf(last().key)!.problem).toBe("storage_full");
  });

  it("refuses what the server would not take, and says why", async () => {
    const { thread } = await start();
    const large = file("large.pdf", "application/pdf");
    Object.defineProperty(large, "size", { value: 26 * 1024 * 1024 });
    const many = Array.from({ length: 11 }, () => photo());
    thread.attachments.add(picked(file("page.html", "text/html"), large, ...many));
    expect(thread.attachments.items.value).toHaveLength(10);
    expect(thread.attachments.rejected.value.map((r) => [r.name, r.reason])).toEqual([["page.html", "type"], ["large.pdf", "size"], ["a.jpg", "count"]]);
    thread.attachments.dismissRejected();
    expect(thread.attachments.rejected.value).toEqual([]);
  });
});

describe("MessageStore", () => {
  const openList = async (setup: ReturnType<typeof createMessages>) => {
    setup.store.openList();
    await settled();
    return setup.store;
  };
  it("moves a chat to the top, counts each new message once, and leaves other chats untouched", async () => {
    const setup = createMessages();
    const store = await openList(setup);
    const untouched = store.conversation(7);
    const event = { type: "message.new" as const, message: message(20, { conversationId: 5, senderId: 5 }) };
    setup.emit(event);
    setup.emit(event);
    expect(store.list.items.map((id) => [id, store.conversation(id)!.unreadCount])).toEqual([[5, 1], [7, 0]]);
    expect(store.conversation(7)).toBe(untouched);
    setup.emit({ type: "message.new", message: message(21, { conversationId: 5, senderId: ME }) });
    expect(store.conversation(5)!.unreadCount).toBe(0);
  });
  it("fetches a chat it has not seen before", async () => {
    const setup = createMessages();
    const store = await openList(setup);
    setup.repository.conversation.mockResolvedValueOnce(conversation(9, { unreadCount: 1 }));
    setup.emit({ type: "message.new", message: message(30, { conversationId: 9, senderId: 9 }) });
    await settled();
    expect(store.list.items[0]).toBe(9);
  });
  it("keeps a message that arrives while the list is being fetched", async () => {
    const setup = createMessages();
    const store = await openList(setup);
    store.connectionChanged(true);
    setup.emit({ type: "message.new", message: message(20, { conversationId: 7 }) });
    await settled();
    expect(store.conversation(7)).toMatchObject({ unreadCount: 1, lastMessage: { id: 20 } });
  });
  it("updates the badge right away when a chat is read here, and the list when it is read in another tab", async () => {
    const setup = createMessages({ conversations: async () => pageOf([conversation(7, { unreadCount: 3 }), conversation(5, { unreadCount: 1 })]) }, { messages: 2 });
    setup.counts.connectionChanged(true);
    const store = await openList(setup);
    expect(setup.counts.current.value.messages).toBe(2);
    store.markRead(7);
    store.markRead(7);
    expect([setup.counts.current.value.messages, store.conversation(7)!.unreadCount]).toEqual([1, 0]);
    expect(setup.repository.markRead).toHaveBeenCalledTimes(1);
    setup.emit({ type: "message.read", conversationId: 5, readerId: ME });
    setup.emit({ type: "counts", counts: { notifications: 4, messages: 0, friendRequests: 1 } });
    expect([store.conversation(5)!.unreadCount, setup.counts.current.value]).toEqual([0, { notifications: 4, messages: 0, friendRequests: 1 }]);
  });
  it("marks own messages as seen when the other person reads them", async () => {
    const setup = createMessages({ messages: async () => pageOf([mine(4, "a")]) });
    const store = await openList(setup);
    store.thread(7).open();
    await settled();
    setup.emit({ type: "message.read", conversationId: 7, readerId: 2 });
    expect(store.thread(7).log.value[0].isRead).toBe(true);
  });
  it("follows who is online in the contacts and the chats", async () => {
    const setup = createMessages();
    const store = await openList(setup);
    store.openContacts();
    await settled();
    setup.emit({ type: "presence", userId: 3, isOnline: true });
    setup.emit({ type: "presence", userId: 7, isOnline: true });
    const contacts = store.contacts.value;
    expect(contacts?.status === "success" && contacts.data.map((p) => [p.id, p.isOnline])).toEqual([[3, true], [2, false]]);
    expect(store.conversation(7)!.others[0].isOnline).toBe(true);
  });
  it("keeps chats further down after a reconnect, unless too much happened meanwhile", async () => {
    const chats = (...numbers: number[]) => numbers.map((id) => conversation(id));
    const pages = vi.fn(async (cursor: string | null) => (cursor ? pageOf(chats(2, 1)) : pageOf(chats(4, 3), "c")));
    const setup = createMessages({ conversations: pages });
    const store = await openList(setup);
    store.list.loadMore();
    await settled();
    expect(store.list.items).toEqual([4, 3, 2, 1]);
    setup.repository.conversations.mockResolvedValueOnce(pageOf([conversation(2, { lastMessage: message(50, { conversationId: 2 }) }), ...chats(4)], "c"));
    store.list.refresh();
    await settled();
    expect([store.list.items, store.list.hasMore]).toEqual([[2, 4, 3, 1], false]);
    setup.repository.conversations.mockResolvedValueOnce(pageOf(chats(9, 8), "c8"));
    store.list.refresh();
    await settled();
    expect([store.list.items, store.list.hasMore]).toEqual([[9, 8], true]);
  });
  it("hides a chat until something new is said, also on the badge, and brings it back to its place", async () => {
    const setup = createMessages({ conversations: async () => pageOf([conversation(7), conversation(5, { unreadCount: 2 }), conversation(4)]) }, { messages: 1 });
    setup.counts.connectionChanged(true);
    const store = await openList(setup);
    const now = () => [store.list.items, setup.counts.current.value.messages];
    const answer = store.hide(5);
    expect(now()).toEqual([[7, 4], 0]);
    expect([await answer, setup.repository.setHidden.mock.calls]).toEqual([true, [[5, true]]]);
    await store.show(5);
    expect([now(), setup.repository.setHidden.mock.lastCall]).toEqual([[[7, 5, 4], 1], [5, false]]);

    setup.repository.setHidden.mockRejectedValueOnce(new Error("cut off"));
    expect(await store.hide(5)).toBe(false);
    expect(store.list.items).toEqual([7, 5, 4]);

    await store.hide(4);
    setup.emit({ type: "message.new", message: message(60, { conversationId: 4 }) });
    // Too late for undoing: it is back already.
    await store.show(4);
    expect([store.list.items, store.conversation(4)!.isHidden]).toEqual([[4, 7, 5], false]);
  });
  it("does not touch the badge when a hidden chat is opened and read", async () => {
    const setup = createMessages({ conversation: async (id) => conversation(id, { unreadCount: 1, isHidden: true }) }, { messages: 3 });
    setup.counts.connectionChanged(true);
    await settled();
    await setup.store.find(9);
    setup.store.markRead(9);
    expect([setup.counts.current.value.messages, setup.repository.markRead.mock.calls]).toEqual([3, [[9]]]);
  });
  it("only loads again on a real reconnect, and only what was opened", async () => {
    const setup = createMessages();
    setup.store.connectionChanged(true);
    setup.store.connectionChanged(true);
    expect(setup.repository.conversations).not.toHaveBeenCalled();
    await openList(setup);
    setup.store.connectionChanged(false);
    expect(setup.repository.conversations).toHaveBeenCalledTimes(1);
    setup.store.connectionChanged(true);
    expect(setup.repository.conversations).toHaveBeenCalledTimes(2);
    expect(setup.repository.contacts).not.toHaveBeenCalled();
  });
});

describe("UnreadCountsStore", () => {
  it("does not let a slow answer overwrite a newer event", async () => {
    const setup = createMessages({}, { messages: 9 });
    setup.counts.connectionChanged(true);
    setup.emit({ type: "counts", counts: { notifications: 0, messages: 1, friendRequests: 0 } });
    await settled();
    expect(setup.counts.current.value.messages).toBe(1);
  });
});
