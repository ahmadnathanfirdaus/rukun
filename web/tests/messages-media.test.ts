import { flushSync } from "compose-typescript";
import { createFakeAudioDecoder, createFakePlayback, createFakeRecorder } from "compose-typescript/audio/testing";
import { createFakeMediaDevices, restoreBrowser } from "compose-typescript/device/testing";
import { createFakePermissions } from "compose-typescript/permissions/testing";
import type { Message } from "rukun-contract";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ChatArea } from "../src/presentation/messages/chat-area.ts";
import { ChatWindows } from "../src/presentation/messages/chat-windows.ts";
import { ME, createMessages, message, pageOf, uploaded, type MessageFakes } from "./messages-fakes.ts";
import { renderSignedIn, settle } from "./support.ts";

let screen: ReturnType<typeof renderSignedIn> | null = null;
class IdleObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
/** The parts that are downloaded when they are used. Once they are known, showing one takes a moment only. */
beforeAll(() => Promise.all([
  import("../src/presentation/messages/attachments/attachment-tray.ts"), import("../src/presentation/messages/voice/voice-recorder.ts"),
  import("../src/presentation/messages/voice/voice-bubble.ts"), import("../src/presentation/messages/media/picture-viewer.ts"),
  import("../src/presentation/messages/media/video-dialog.ts"),
]));
beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("IntersectionObserver", IdleObserver);
  vi.stubGlobal("ResizeObserver", IdleObserver);
});
afterEach(() => {
  screen?.dispose();
  screen = null;
  restoreBrowser();
  vi.unstubAllGlobals();
});
const find = <E extends HTMLElement>(selector: string) => screen!.container.querySelector<E>(selector)!;
const all = <E extends HTMLElement>(selector: string) => [...screen!.container.querySelectorAll<E>(selector)];
const named = (label: string) => find(`[aria-label="${label}"]`);
const byText = (text: string) => all("button").find((b) => b.textContent === text)!;
const click = async (el: HTMLElement) => {
  el.click();
  await settle();
};
const log = () => find("[role=log]");
/** Numbers and their units are kept together by a space that does not break. */
const sizes = (text: string) => text.replaceAll(" B", "\u00a0B").replaceAll(" KB", "\u00a0KB");

const openChat = async (items: Message[] = [message(1)], fakes: MessageFakes = {}) => {
  const setup = createMessages({ messages: async () => pageOf([...items].reverse()) }, {}, fakes);
  screen = renderSignedIn(() => ChatArea(setup.dock, () => ChatWindows(setup)));
  await settle();
  setup.dock.open(7);
  await settle();
  await settle();
  return setup;
};
const file = (name: string, type: string) => new File(["content"], name, { type });

describe("attachments in the composer", () => {
  const paste = async (...files: File[]) => {
    const event = Object.assign(new Event("paste", { bubbles: true, cancelable: true }), { clipboardData: { files, types: ["Files"] } });
    find("textarea").dispatchEvent(event);
    await settle();
  };

  it("shows pasted files before sending, says why one is left out, and sends the rest", async () => {
    createFakePlayback();
    const { upload, repository } = await openChat();
    await paste(file("a.jpg", "image/jpeg"), file("notes.pdf", "application/pdf"), file("page.html", "text/html"));
    const tray = named("About to be sent");
    expect([...tray.querySelectorAll("li")].map((li) => li.querySelector("img")?.alt ?? li.textContent)).toEqual(["a.jpg", expect.stringContaining("notes.pdf")]);
    expect(find("[role=alert]").textContent).toContain("page.html cannot be sent");
    expect(byText("Photo quality: High").getAttribute("aria-haspopup")).toBe("dialog");

    await click(named("Remove notes.pdf from the message"));
    await click(named("Send"));
    expect(upload.mock.calls.map(([f]) => f.name)).toEqual(["a.jpg"]);
    expect(repository.send).toHaveBeenCalledTimes(1);
    expect(named("About to be sent")).toBeNull();
  });

  it("shows progress in the bubble, with buttons to pause, go on, and stop", async () => {
    createFakePlayback();
    const { store } = await openChat(undefined, {
      upload: (_f, _c, { signal, onProgress }) => new Promise((_done, fail) => {
        onProgress(3);
        signal.addEventListener("abort", () => fail(signal.reason));
      }),
    });
    await paste(file("report.pdf", "application/pdf"));
    await click(named("Send"));
    expect(log().textContent).toContain(sizes("3 B of 7 B"));
    await click(named("Pause"));
    expect(log().textContent).toContain("Paused");
    await click(named("Resume"));
    expect(log().textContent).toContain(sizes("3 B of 7 B"));
    await click(named("Cancel"));
    expect([log().textContent!.includes("report.pdf"), store.thread(7).log.value.length]).toEqual([false, 1]);
  });

  it("offers another try after a failure, but not for a file that cannot be sent at all", async () => {
    createFakePlayback();
    const { upload } = await openChat();
    upload.mockRejectedValueOnce(new Error("cut off"));
    await paste(file("report.pdf", "application/pdf"));
    await click(named("Send"));
    expect(log().textContent).toContain("Not sent.");
    await click(byText("Send again"));
    expect(log().textContent).toContain("Sent");

    upload.mockRejectedValueOnce(Object.assign(new Error("refused"), { status: 422 }));
    await paste(file("other.pdf", "application/pdf"));
    await click(named("Send"));
    expect(log().textContent).toContain("The server refused this file.");
    expect([byText("Send again"), Boolean(byText("Delete"))]).toEqual([undefined, true]);
  });
});

describe("received files", () => {
  it("shows documents as downloads with their size, and opens pictures and videos over the page", async () => {
    const playback = createFakePlayback();
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.open = true; };
    await openChat([
      message(1, { text: "", media: uploaded(11, { kind: "file", fileName: "Budget.xlsx", sizeBytes: 2048 }) }),
      message(2, { senderId: 7, text: "", mediaUrl: "/media/uploads/12", media: uploaded(12) }),
      message(3, { senderId: 7, text: "", media: uploaded(13, { kind: "video", posterUrl: "/media/uploads/14", durationMs: 65_000 }) }),
      message(4, { senderId: 7, text: "", mediaUrl: "/media/uploads/15", media: uploaded(15) }),
    ]);
    const link = named("Download Budget.xlsx");
    expect([link.getAttribute("href"), link.getAttribute("download"), link.textContent]).toEqual(["/media/uploads/11", "Budget.xlsx", expect.stringContaining(sizes("2 KB"))]);

    const [first] = all("[aria-label='Photo from Person 7']");
    await click(first);
    const viewer = named("Photos in this chat");
    expect(viewer.textContent).toContain("1 of 2");
    await click(viewer.querySelector<HTMLElement>("[aria-label='Next photo']")!);
    expect(viewer.textContent).toContain("2 of 2");
    await click(viewer.querySelector<HTMLElement>("[aria-label='Close']")!);

    const video = named("Play the video from Person 7");
    expect([video.textContent, find("video")]).toEqual(["1:05", null]);
    await click(video);
    await settle();
    expect([find("video").getAttribute("src"), playback.playing.length]).toEqual(["/media/uploads/13", 1]);
  });

  it("goes on with the next voice message, plays one at a time, and stops when the window closes", async () => {
    const playback = createFakePlayback({ infoOf: () => ({ durationMs: 2000 }) });
    const voice = (id: number) => message(id, { text: "", media: uploaded(id, { kind: "audio", durationMs: 2000, waveform: [0.2, 1] }) });
    const { dock } = await openChat([voice(1), voice(2), message(3), voice(4)]);
    const [first, second, last] = all<HTMLAudioElement>("audio");
    const play = (audio: HTMLAudioElement) => click(audio.parentElement!.querySelector<HTMLElement>("[aria-label='Play']")!);
    await play(first);
    expect(playback.playing).toEqual([first]);
    playback.advance(first, 2000);
    await settle();
    await settle();
    expect(playback.playing).toEqual([second]);
    await play(last);
    expect(playback.playing).toEqual([last]);
    dock.close(7);
    await settle();
    expect(playback.playing).toEqual([]);
  });
});

describe("recording a voice message", () => {
  const prepare = (microphone: "prompt" | "denied" | "unsupported" = "prompt", microphones?: string[]) => {
    const permissions = createFakePermissions({ microphone });
    const media = microphone === "unsupported" ? null : createFakeMediaDevices({ permissions, microphones });
    createFakeRecorder();
    createFakeAudioDecoder([0.1, 0.5, 1, 0.5]);
    const playback = createFakePlayback();
    return { permissions, media, playback };
  };
  const pointer = (target: EventTarget, type: string, more: object = {}) => {
    target.dispatchEvent(Object.assign(new Event(type, { bubbles: true }), { button: 0, pointerId: 1, clientX: 0, ...more }));
    flushSync();
  };

  it("asks for the microphone only then, can be heard first, and sends the length and waveform", async () => {
    const { permissions, media } = prepare();
    const { upload, repository } = await openChat();
    expect(permissions.asked).toEqual([]);
    await click(named("Record a voice message"));
    expect([permissions.asked, media!.running, find("textarea")]).toEqual([["microphone"], ["audio:Microphone"], null]);
    expect(document.activeElement).toBe(named("Stop and listen"));
    await settle(250);
    expect(Number(find("[role=timer]").textContent!.split(":")[0])).toBe(0);
    await click(named("Stop and listen"));
    await settle(20);
    expect([media!.running, Boolean(find("[role=group][aria-label='Your recording'] audio"))]).toEqual([[], true]);
    expect(upload).not.toHaveBeenCalled();
    await click(named("Send the voice message"));
    await settle(20);
    const [sent, completion] = upload.mock.calls[0];
    expect([sent.name, sent.type, completion.waveform?.length]).toEqual(["voice-message.m4a", "audio/mp4", 32]);
    expect(completion.durationMs).toBeGreaterThan(100);
    expect(repository.send).toHaveBeenCalledTimes(1);
    expect(find("textarea")).not.toBeNull();
  });

  it("holding sends when the button is let go, also from the first message on, and keeps the text field", async () => {
    const { permissions, media } = prepare();
    permissions.set("microphone", "granted");
    const { upload, repository } = await openChat();
    const button = named("Record a voice message");
    pointer(button, "pointerdown");
    await settle(350);
    expect([media!.running, Boolean(find("textarea")), named("Recording").textContent]).toEqual([["audio:Microphone"], true, expect.stringContaining("Slide to cancel")]);
    // A finger stays on the button it pressed, so that one may not go away.
    expect(named("Record a voice message")).toBe(button);
    await settle(900);
    pointer(button, "pointerup");
    button.click();
    await settle(50);
    expect([media!.running, upload.mock.calls.length, repository.send.mock.calls.length, named("Recording")]).toEqual([[], 1, 1, null]);
  });

  it("holding and sliding to the left throws the recording away", async () => {
    const { permissions, media } = prepare();
    permissions.set("microphone", "granted");
    const { upload } = await openChat();
    pointer(named("Record a voice message"), "pointerdown");
    await settle(350);
    await settle(800);
    pointer(window, "pointermove", { clientX: -40 });
    expect(media!.running).toHaveLength(1);
    pointer(window, "pointermove", { clientX: -120 });
    await settle(20);
    pointer(window, "pointerup");
    await settle(60);
    expect([media!.running, named("Recording"), upload.mock.calls.length]).toEqual([[], null, 0]);
  });

  it("goes on with buttons when the browser took the finger away", async () => {
    const { permissions, media } = prepare();
    permissions.set("microphone", "granted");
    const { upload } = await openChat();
    pointer(named("Record a voice message"), "pointerdown");
    await settle(1200);
    pointer(window, "pointercancel");
    await settle(20);
    expect([media!.running.length, Boolean(named("Discard the recording")), upload.mock.calls.length]).toEqual([1, true, 0]);
  });

  it("holding sends nothing by itself while the browser still had to ask", async () => {
    const { media } = prepare();
    const { upload } = await openChat();
    pointer(named("Record a voice message"), "pointerdown");
    await settle(350);
    expect(media!.running).toEqual(["audio:Microphone"]);
    await settle(800);
    pointer(window, "pointerup");
    await settle(20);
    expect([media!.running, Boolean(named("Send the voice message")), upload.mock.calls.length]).toEqual([[], true, 0]);
  });

  it("throws the recording away on Escape without closing the window, and lets go of the microphone with it", async () => {
    const { media } = prepare();
    const { dock } = await openChat();
    await click(named("Record a voice message"));
    document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await settle();
    expect([media!.running, dock.chats.value.length, Boolean(find("textarea"))]).toEqual([[], 1, true]);
    await click(named("Record a voice message"));
    expect(media!.running).toHaveLength(1);
    dock.close(7);
    await settle();
    expect(media!.running).toEqual([]);
  });

  it.each([
    ["denied", undefined, "Rukun may not use the microphone."],
    ["prompt", [], "No microphone was found"],
    ["unsupported", undefined, "cannot be recorded in this browser"],
  ] as const)("explains when it is not possible (%s), and everything else goes on", async (microphone, microphones, text) => {
    prepare(microphone, microphones && [...microphones]);
    const { repository } = await openChat();
    await click(named("Record a voice message"));
    expect(find("[role=alert]").textContent).toContain(text);
    const field = find<HTMLTextAreaElement>("textarea");
    field.value = "Then in writing";
    field.dispatchEvent(new Event("input", { bubbles: true }));
    await click(named("Send"));
    expect(repository.send.mock.calls[0][1].text).toBe("Then in writing");
    await click(named("Close"));
    expect(find("[role=alert]")).toBeNull();
  });
});

it("Enter that confirms a word of an input method does not send", async () => {
  const { repository } = await openChat([message(1, { senderId: ME })]);
  const field = find<HTMLTextAreaElement>("textarea");
  field.value = "こんにちは";
  field.dispatchEvent(new Event("input", { bubbles: true }));
  const press = (more: KeyboardEventInit) => field.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true, ...more }));
  press({ isComposing: true });
  await settle();
  expect(repository.send).not.toHaveBeenCalled();
  press({});
  await settle();
  expect(repository.send).toHaveBeenCalledTimes(1);
});
