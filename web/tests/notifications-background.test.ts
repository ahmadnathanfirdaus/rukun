import { mutableStateOf } from "compose-typescript";
import { createFakePermissions, replaceInBrowser, restoreBrowser } from "compose-typescript/permissions/testing";
import type { PushSubscriptionInput } from "rukun-contract";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PushRepository } from "../src/domain/notifications/push-repository.ts";
import { releaseBrowser } from "../src/presentation/notifications/alerts/release-browser.ts";
import { SystemNotificationCard } from "../src/presentation/notifications/alerts/system-notification-card.ts";
import { TabTurn } from "../src/presentation/notifications/alerts/tab-turn.ts";
import { AppCard } from "../src/presentation/notifications/app-card.ts";
import { BackgroundTasks } from "../src/presentation/notifications/background-tasks.ts";
import { BackgroundWork } from "../src/presentation/notifications/background-work.ts";
import { OfflineScreen } from "../src/presentation/notifications/offline-screen.ts";
import { messages } from "../src/presentation/shell/locals.ts";
import { ME, conversation, createMessages, createNotifications, fakeLive, message, notification } from "./messages-fakes.ts";
import { me, renderSignedIn, settle } from "./support.ts";

let screen: ReturnType<typeof renderSignedIn> | null = null;
beforeEach(() => {
  messages.dismiss();
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
});
afterEach(() => {
  screen?.dispose();
  screen = null;
  restoreBrowser();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** A browser with a service worker and a push service. */
const createFakePush = (status: "granted" | "prompt" | "denied" = "granted") => {
  const permissions = createFakePermissions({ notifications: status });
  let subscription: { endpoint: string } | null = null;
  const unsubscribe = vi.fn(async () => { subscription = null; return true; });
  const create = () => ({ endpoint: "https://push.test/1", options: {}, toJSON: () => ({ endpoint: "https://push.test/1", keys: { p256dh: "p", auth: "a" } }), unsubscribe });
  const registration = { active: { postMessage: vi.fn() }, getNotifications: async () => [], pushManager: { getSubscription: async () => subscription, subscribe: async () => (subscription = create()) } };
  replaceInBrowser(window, "isSecureContext", true);
  replaceInBrowser(window, "PushManager", class {});
  replaceInBrowser(window, "Notification", class {
    static get permission() { return permissions.statusOf("notifications") === "prompt" ? "default" : permissions.statusOf("notifications"); }
    static requestPermission = async () => ((await permissions.ask("notifications")) ? "granted" : "denied");
  });
  replaceInBrowser(navigator, "serviceWorker", Object.assign(new EventTarget(), { getRegistration: async () => registration, ready: Promise.resolve(registration) }));
  return { permissions, unsubscribe, get isSubscribed() { return subscription !== null; } };
};
const createRepository = () => ({
  publicKey: vi.fn(async () => "AQID"), save: vi.fn(async (_s: PushSubscriptionInput) => {}), remove: vi.fn(async (_endpoint: string) => {}),
}) satisfies PushRepository;

const createWork = (settings: Parameters<typeof createMessages>[1] = {}) => {
  const chats = createMessages({ conversation: async (id) => conversation(id) }, settings);
  const news = createNotifications([]);
  const live = fakeLive();
  const tasks = new BackgroundTasks(live.live);
  const popup = mutableStateOf(false);
  const push = createRepository();
  const { alerts, output } = chats;
  const show = (more: () => void = () => {}) => {
    screen = renderSignedIn(() => {
      BackgroundWork({ tasks, chats: chats.store, store: news.store, counts: chats.counts, alerts, push, turn: new TabTurn("test"), popup, userId: me.id });
      more();
    });
  };
  return { ...chats, emit: live.emit, news, tasks, popup, push, alerts, output, show };
};

describe("news", () => {
  it("that arrives before the code is there starts the download, and is announced afterwards in its order", async () => {
    const work = createWork();
    const announce = vi.spyOn(work.alerts, "announce").mockResolvedValue();
    expect(work.tasks.isNeeded.value).toBe(false);
    work.emit({ type: "message.new", message: message(20, { senderId: 7 }) });
    work.emit({ type: "notification.new", notification: notification(5) });
    expect([work.tasks.isNeeded.value, announce.mock.calls.length]).toEqual([true, 0]);
    work.show();
    await settle();
    expect(announce.mock.calls.map(([a]) => a.tag).sort()).toEqual(["conversation-7", "post_comment-/posts/5"]);
    work.emit({ type: "message.new", message: message(21, { senderId: 7 }) });
    await settle();
    expect(announce).toHaveBeenCalledTimes(3);
  });

  it("about messages names the sender once, and is silent about own ones", async () => {
    const work = createWork();
    const announce = vi.spyOn(work.alerts, "announce").mockResolvedValue();
    work.show();
    const event = { type: "message.new" as const, message: message(20, { senderId: 7 }) };
    for (const e of [event, event, { ...event, message: message(21, { senderId: ME }) }]) work.emit(e);
    await settle();
    expect(announce).toHaveBeenCalledTimes(1);
    const [sent] = announce.mock.calls[0];
    expect(sent).toMatchObject({ id: "message-20", title: "Person 7", body: "Message 20", iconUrl: "/a/7.svg", href: "/messages/7" });
    expect(sent.isOnPage!()).toBe(false);
    const close = work.store.thread(7).open();
    expect(sent.isOnPage!()).toBe(true);
    close();
    // A window that does not fit on the screen.
    work.store.thread(7).open(() => false);
    expect(sent.isOnPage!()).toBe(false);
  });

  it("shows a short message with a way there, unless the menu is open", async () => {
    const work = createWork();
    work.show();
    const navigate = vi.spyOn(screen!.router, "navigate").mockImplementation(() => undefined);
    work.emit({ type: "notification.new", notification: notification(5) });
    expect(messages.current.value).toMatchObject({ text: "Person 2 commented on your post.", action: { label: "Open" } });
    messages.current.value!.action!.onClick();
    expect(navigate).toHaveBeenCalledWith("/posts/5");
    messages.dismiss();
    work.popup.value = true;
    work.emit({ type: "notification.new", notification: notification(6) });
    expect(messages.visible.value).toBe(false);
  });

  it("keeps the number of the badge on the icon of the app", async () => {
    const setAppBadge = vi.fn(async (_count?: number) => {});
    replaceInBrowser(navigator, "setAppBadge", setAppBadge);
    const work = createWork();
    work.show();
    work.counts.change({ messages: 2, notifications: 3 });
    await settle();
    expect(setAppBadge).toHaveBeenLastCalledWith(5);
  });
});

it("a chat that was closed during a lost connection catches up when it is opened again", async () => {
  const work = createWork();
  work.show();
  const thread = work.store.thread(7);
  thread.open()();
  await settle();
  for (const isConnected of [false, true]) {
    work.connected.value = isConnected;
    await settle();
  }
  const calls = work.repository.messages.mock.calls.length;
  thread.open();
  expect(work.repository.messages).toHaveBeenCalledTimes(calls + 1);
});

describe("push messages", () => {
  const card = (alerts: ReturnType<typeof createWork>["alerts"]) => SystemNotificationCard({ alerts, place: "page" });
  const button = (text: string) => [...screen!.container.querySelectorAll("button")].find((b) => b.textContent === text)!;
  const toggle = () => screen!.container.querySelector<HTMLInputElement>("[role=switch]")!;
  const ready = async () => { for (let i = 0; i < 4; i++) await settle(); };

  it("start with a click on the explanation, and end with the switch", async () => {
    const browser = createFakePush("prompt");
    const { alerts, push, show } = createWork();
    show(() => card(alerts));
    await ready();
    expect(screen!.container.textContent).toContain("also while Rukun is closed");
    expect([browser.permissions.asked, push.publicKey.mock.calls.length]).toEqual([[], 0]);
    button("Turn on notifications").click();
    await ready();
    expect(browser.permissions.asked).toEqual(["notifications"]);
    expect(push.save.mock.lastCall).toEqual([{ endpoint: "https://push.test/1", keys: { p256dh: "p", auth: "a" }, language: "en" }]);
    expect([toggle().checked, alerts.settings.value.pushUserId]).toEqual([true, me.id]);
    expect(screen!.container.textContent).toContain("News also arrives while Rukun is closed.");
    toggle().click();
    await ready();
    expect([browser.isSubscribed, push.remove.mock.calls, toggle().checked]).toEqual([false, [["https://push.test/1"]], false]);
  });

  it("follow the language of the page", async () => {
    createFakePush();
    const { alerts, push, show } = createWork();
    alerts.change({ pushUserId: me.id });
    show();
    await ready();
    screen!.router.navigate("/id/friends");
    await ready();
    expect(push.save.mock.calls.map(([subscription]) => subscription.language)).toEqual(["en", "id"]);
  });

  it("come back by themselves after signing in again, but not for someone else on the same device", async () => {
    const browser = createFakePush();
    const other = createWork();
    other.alerts.change({ pushUserId: me.id + 1 });
    other.show();
    await ready();
    expect(browser.isSubscribed).toBe(false);
    screen!.dispose();

    const same = createWork();
    same.alerts.change({ pushUserId: me.id });
    same.show();
    await ready();
    expect([browser.isSubscribed, same.push.save.mock.calls.length]).toEqual([true, 1]);
    await releaseBrowser(same.push);
    expect([browser.isSubscribed, same.push.remove.mock.calls]).toEqual([false, [["https://push.test/1"]]]);
  }, 10_000);

  it("say when the server did not take them", async () => {
    createFakePush();
    const work = createWork();
    work.push.save.mockRejectedValue(new Error("cut off"));
    work.show(() => card(work.alerts));
    await ready();
    expect([toggle().checked, screen!.container.textContent]).toEqual([false, expect.stringContaining("cannot receive news")]);
  });

  it("take over from the page once it is hidden for a moment, so nothing is announced twice", async () => {
    vi.useFakeTimers();
    const { alerts, output, turn, attention } = createWork();
    alerts.connectPush({ isReady: true, isSupported: true, isSubscribed: true, isBusy: false, unsupportedReason: null, error: null, subscribe: async () => true, unsubscribe: async () => true });
    const alert = { id: "1", tag: "conversation-7", title: "Ani", body: "Hello", iconUrl: "", href: "/messages/7", hasSound: true, topic: "messages" as const };
    Object.assign(attention, { isVisible: false, hasFocus: false });
    alerts.visibilityChanged(false);
    // The server may not know yet that nobody is looking.
    await alerts.announce(alert);
    expect(output.show).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(4000);
    await alerts.announce(alert);
    expect([output.show.mock.calls.length, output.playSound.mock.calls.length, turn.claim.mock.calls.length]).toEqual([1, 0, 1]);
    // In view next to another window: then the server sends nothing.
    Object.assign(attention, { isVisible: true });
    alerts.visibilityChanged(true);
    await alerts.announce(alert);
    expect(output.show).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });

  it("on an iPhone, installing comes first, with the steps", async () => {
    replaceInBrowser(window, "isSecureContext", true);
    replaceInBrowser(window, "Notification", undefined);
    replaceInBrowser(window, "PushManager", undefined);
    replaceInBrowser(navigator, "userAgent", "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1");
    const { alerts, show } = createWork();
    show(() => { card(alerts); AppCard(); });
    await ready();
    const text = screen!.container.textContent;
    expect(text).toContain("once Rukun is on the home screen");
    expect(text).toContain("Tap the Share button, then choose Add to Home Screen.");
  });
});

it("starting without a connection says so, and goes on once it is back", async () => {
  replaceInBrowser(navigator, "onLine", false);
  const retry = vi.fn();
  screen = renderSignedIn(() => OfflineScreen(retry));
  await settle();
  expect(screen.container.textContent).toContain("You are offline");
  window.dispatchEvent(new Event("online"));
  await settle();
  expect([retry.mock.calls.length, screen.container.textContent]).toEqual([1, expect.stringContaining("The server cannot be reached")]);
});
