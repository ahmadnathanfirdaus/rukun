import { createFakeNotifications, createFakePageVisibility } from "compose-typescript/device/testing";
import { createFakePermissions, restoreBrowser } from "compose-typescript/permissions/testing";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { alertSettingsStorage } from "../src/data/notifications/alert-settings-storage.ts";
import { alertOf } from "../src/presentation/messages/message-alert.ts";
import { AlertPresenter } from "../src/presentation/notifications/alerts/alert-presenter.ts";
import type { Alert } from "../src/presentation/notifications/alerts/alert-center.ts";
import { createMessageSound } from "../src/presentation/notifications/alerts/message-sound.ts";
import { SystemNotificationCard } from "../src/presentation/notifications/alerts/system-notification-card.ts";
import { TabTurn } from "../src/presentation/notifications/alerts/tab-turn.ts";
import { conversation, createAlerts, message, uploaded } from "./messages-fakes.ts";
import { renderSignedIn, settle, summary } from "./support.ts";

const alert = (more: Partial<Alert> = {}): Alert => ({
  id: "message-1", tag: "conversation-7", title: "Ani", body: "Hello", iconUrl: "/a/2.svg", href: "/messages/7", hasSound: true, topic: "messages", ...more,
});
const HIDDEN = { isVisible: false, hasFocus: false };

describe("AlertCenter", () => {
  it("only makes a sound for someone who is using the page, and keeps other tabs quiet", async () => {
    const { alerts, output, turn } = createAlerts();
    await alerts.announce(alert());
    expect([output.show.mock.calls.length, output.playSound.mock.calls.length, turn.decline.mock.calls]).toEqual([0, 1, [["message-1"]]]);
  });
  it("stays silent about a conversation that is open in view, also in a window next to the one in use", async () => {
    const { alerts, output, turn } = createAlerts({}, { isVisible: true, hasFocus: false });
    await alerts.announce(alert({ isOnPage: () => true }));
    expect([output.show.mock.calls.length, output.playSound.mock.calls.length, turn.decline.mock.calls.length]).toEqual([0, 0, 1]);
    await alerts.announce(alert({ isOnPage: () => false }));
    expect(output.show).toHaveBeenCalledTimes(1);
  });
  it("uses the system in the background, even with the conversation open there, and leaves the sound to it", async () => {
    const { alerts, output } = createAlerts({}, HIDDEN);
    await alerts.announce(alert({ isOnPage: () => true }));
    expect([output.show.mock.calls.length, output.playSound.mock.calls.length]).toEqual([1, 0]);
  });
  it("does nothing when another tab takes care of it", async () => {
    const { alerts, output, turn } = createAlerts({}, HIDDEN);
    turn.claim.mockResolvedValueOnce(false);
    await alerts.announce(alert());
    expect([output.show.mock.calls.length, output.playSound.mock.calls.length]).toEqual([0, 0]);
  });
  it("makes a sound when the system does not show it, unless sounds are off", async () => {
    const { alerts, output, save } = createAlerts({}, HIDDEN);
    output.show.mockResolvedValue(false);
    await alerts.announce(alert());
    await alerts.announce(alert({ hasSound: false }));
    expect(output.playSound).toHaveBeenCalledTimes(1);
    alerts.change({ hasSound: false });
    await alerts.announce(alert());
    expect(output.playSound).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenLastCalledWith({ hasSound: false, hasSystemNotifications: true, isIntroDismissed: false, pushUserId: null, mutedTopics: [], quietHours: null });
    alerts.change({ hasSystemNotifications: false });
    await alerts.announce(alert());
    expect(output.show).toHaveBeenCalledTimes(3);
  });
});

describe("TabTurn", () => {
  /** Tabs of one browser: what one posts, the others hear. */
  const stubChannels = () => {
    const channels = new Set<FakeChannel>();
    class FakeChannel {
      onmessage: ((event: { data: unknown }) => void) | null = null;
      constructor() { channels.add(this); }
      postMessage(data: unknown) { for (const other of channels) if (other !== this) other.onmessage?.({ data }); }
      close() { channels.delete(this); }
    }
    vi.stubGlobal("BroadcastChannel", FakeChannel);
    return channels;
  };
  const stubLocks = () => {
    const held = new Set<string>();
    vi.stubGlobal("navigator", { locks: {
      request: async (name: string, _options: unknown, work: (lock: object | null) => Promise<void>) => {
        if (held.has(name)) return work(null);
        held.add(name);
        await work({});
        held.delete(name);
      },
    } });
  };
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("gives one of several tabs in the background the turn, also when their timers are late", async () => {
    stubChannels();
    stubLocks();
    const [a, b] = [new TabTurn("t"), new TabTurn("t")];
    const first = a.claim("1");
    await vi.advanceTimersByTimeAsync(3000);
    const second = b.claim("1");
    await vi.advanceTimersByTimeAsync(3000);
    expect([await first, await second]).toEqual([true, false]);
    const other = b.claim("2");
    await vi.advanceTimersByTimeAsync(1000);
    expect(await other).toBe(true);
  });
  it("gives nobody the turn once a tab in view has it, whichever hears about it first", async () => {
    const channels = stubChannels();
    stubLocks();
    const [inView, hidden] = [new TabTurn("t"), new TabTurn("t")];
    const leave = [inView.join(), hidden.join()];
    const early = hidden.claim("1");
    inView.decline("1");
    inView.decline("2");
    const late = hidden.claim("2");
    await vi.advanceTimersByTimeAsync(1000);
    expect([await early, await late]).toEqual([false, false]);
    leave.forEach((end) => end());
    expect(channels.size).toBe(0);
  });
  it("works in browsers without channels or locks", async () => {
    vi.stubGlobal("BroadcastChannel", undefined);
    vi.stubGlobal("navigator", {});
    const turn = new TabTurn("t");
    turn.join()();
    turn.decline("1");
    const claim = turn.claim("2");
    await vi.advanceTimersByTimeAsync(1000);
    expect(await claim).toBe(true);
  });
});

describe("in the browser", () => {
  let screen: ReturnType<typeof renderSignedIn>;
  afterEach(() => {
    screen.dispose();
    restoreBrowser();
    localStorage.clear();
  });
  const buttons = () => [...screen.container.querySelectorAll("button")];

  it("shows a notification of the system that opens its page, and takes it back once the person returns", async () => {
    const notifications = createFakeNotifications();
    const visibility = createFakePageVisibility(false);
    const { alerts, attention } = createAlerts({}, { ...HIDDEN });
    screen = renderSignedIn(() => AlertPresenter({ alerts, turn: new TabTurn("test") }));
    const navigate = vi.spyOn(screen.router, "navigate").mockImplementation(() => undefined);
    await settle();
    await alerts.announce(alert());
    expect(notifications.shown).toEqual([{ title: "Ani", body: "Hello", tag: "conversation-7", via: "page" }]);
    notifications.click("Ani");
    expect(navigate).toHaveBeenCalledWith("/messages/7");
    await alerts.announce(alert());
    expect(notifications.shown).toHaveLength(1);
    Object.assign(attention, { isVisible: true, hasFocus: true });
    visibility.setVisible(true);
    await settle();
    expect(notifications.shown).toEqual([]);
  });

  it("explains notifications first, and only asks after a click", async () => {
    const permissions = createFakePermissions();
    createFakeNotifications({ permissions });
    const { alerts } = createAlerts();
    screen = renderSignedIn(() => SystemNotificationCard({ alerts, place: "page" }));
    await settle();
    expect([screen.container.textContent, permissions.asked]).toEqual([expect.stringContaining("Rukun bisa memberi tahu Anda"), []]);
    buttons().find((b) => b.textContent === "Aktifkan notifikasi")!.click();
    await settle();
    await settle();
    expect(permissions.asked).toEqual(["notifications"]);
    const toggle = screen.container.querySelector<HTMLInputElement>("[role=switch]")!;
    expect([toggle.closest("label")!.textContent, toggle.checked]).toEqual(["Notifikasi sistem", true]);
    toggle.click();
    await settle();
    expect(alerts.settings.value.hasSystemNotifications).toBe(false);
  });

  it("does not come back in the menu after 'not now', and says how to undo a refusal on the page", async () => {
    const permissions = createFakePermissions();
    createFakeNotifications({ permissions });
    const { alerts } = createAlerts();
    screen = renderSignedIn(() => {
      SystemNotificationCard({ alerts, place: "menu" });
      SystemNotificationCard({ alerts, place: "page" });
    });
    await settle();
    expect(screen.container.querySelectorAll("section")).toHaveLength(2);
    buttons().find((b) => b.textContent === "Nanti saja")!.click();
    await settle();
    expect([screen.container.querySelectorAll("section").length, alerts.settings.value.isIntroDismissed]).toEqual([1, true]);
    permissions.set("notifications", "denied");
    await settle();
    expect(screen.container.textContent).toContain("Notifikasi sistem diblokir.");
  });
});

it("describes messages without words, and names the sender in a group", () => {
  const voice = message(1, { text: "", media: uploaded(1, { kind: "audio" }) });
  const group = conversation(7, { isGroup: true, title: "Family", others: [summary(2), summary(3)] });
  expect([alertOf(voice, group, "id").body, alertOf(voice, conversation(7, { others: [summary(2)] }), "en").body])
    .toEqual(["Person 2: Mengirim pesan suara", "Sent a voice message"]);
});

it("makes a short sound as a complete WAV file", () => {
  const bytes = Uint8Array.from(atob(createMessageSound().split(",")[1]), (c) => c.charCodeAt(0));
  const view = new DataView(bytes.buffer);
  expect([String.fromCharCode(...bytes.slice(0, 4)), view.getUint32(4, true) + 8, view.getUint32(40, true) + 44]).toEqual(["RIFF", bytes.length, bytes.length]);
  const samples = new Int16Array(bytes.buffer, 44);
  const loudest = Math.max(...samples.map(Math.abs));
  expect([loudest > 5000, loudest < 32_000, Math.abs(samples.at(-1)!) < 1000]).toEqual([true, true, true]);
});

it("remembers the settings on this device, and survives damaged storage", () => {
  localStorage.setItem("rukun-alerts", "{");
  expect(alertSettingsStorage.load().hasSound).toBe(true);
  const settings = { hasSound: false, hasSystemNotifications: true, isIntroDismissed: true, pushUserId: 4, mutedTopics: ["sales" as const], quietHours: { from: "22:00" as const, to: "06:00" as const } };
  alertSettingsStorage.save(settings);
  expect(alertSettingsStorage.load()).toEqual(settings);
  localStorage.setItem("rukun-alerts", JSON.stringify({ hasSound: "no", pushUserId: "4" }));
  expect(alertSettingsStorage.load()).toMatchObject({ hasSound: true, pushUserId: null });
  localStorage.clear();
});
