import { flushSync, mutableStateOf } from "compose-typescript";
import type { Notification, NotificationKind } from "rukun-contract";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { splitByAge } from "../src/domain/notifications/notification-list.ts";
import { notificationText, splitAtName } from "../src/presentation/notifications/notification-text.ts";
import { HeaderPopup } from "../src/presentation/notifications/header-popup.ts";
import { NotificationsPanel } from "../src/presentation/notifications/notifications-panel.ts";
import { NotificationsScreen } from "../src/presentation/notifications/notifications-screen.ts";
import { messages } from "../src/presentation/shell/locals.ts";
import indonesian from "../src/resources/notifications/values-id/strings.json";
import { createNotifications, notification } from "./messages-fakes.ts";
import { renderSignedIn, settle, summary } from "./support.ts";

const HOUR = 60 * 60_000;
const ago = (hours: number) => new Date(Date.now() - hours * HOUR).toISOString();

describe("wording", () => {
  const ani = { ...summary(2), name: "Ani" };
  const said = (locale: "en" | "id", kind: NotificationKind, more: Partial<Notification> = {}) => notificationText(locale, notification(1, { kind, actor: ani, ...more }));

  it.each<[NotificationKind, Partial<Notification>, string]>([
    ["friend_request", {}, "Ani sent you a friend request."],
    ["friend_accepted", {}, "Ani accepted your friend request."],
    ["post_reaction", { reaction: "like", excerpt: "Morning!" }, "Ani liked your post: “Morning!”"],
    ["post_reaction", { reaction: "wow", otherCount: 1 }, "Ani and 1 other person reacted to your post."],
    ["post_comment", { otherCount: 3 }, "Ani and 3 other people commented on your post."],
    ["comment_reply", { excerpt: "Agreed" }, "Ani replied to your comment: “Agreed”"],
    ["comment_reaction", { reaction: "love" }, "Ani reacted to your comment."],
    ["post_share", {}, "Ani shared your post."],
    ["group_post", { excerpt: "Coffee Lovers" }, "Ani posted in Coffee Lovers."],
    ["event_invite", { excerpt: "Reunion" }, "Ani invited you to Reunion."],
    ["event_cancelled", { excerpt: "Reunion" }, "Ani cancelled Reunion."],
    ["birthday", {}, "Ani has a birthday today. Send your wishes!"],
    ["birthday", { otherCount: 2 }, "Ani and 2 other people have birthdays today. Send your wishes!"],
  ])("%s %o", (kind, more, en) => expect(said("en", kind, more)).toBe(en));

  it("is also there in Indonesian", () => {
    const others = indonesian.actors_more.replace("%1$s", "Ani").replace("%2$s", "3");
    expect(said("id", "friend_request")).toBe(indonesian.friend_request.replace("%s", "Ani"));
    expect(said("id", "post_comment", { otherCount: 3 })).toBe(indonesian.without_quote.replace("%s", indonesian.post_comment.replace("%s", others)));
    expect(said("id", "event_invite", { excerpt: "Reunion" })).toBe(indonesian.event_invite_to.replace("%1$s", "Ani").replace("%2$s", "Reunion"));
  });

  it("finds the name that is shown in bold", () => {
    expect(splitAtName("Ani liked your post.", "Ani")).toEqual(["", "Ani", " liked your post."]);
  });
});

it("separates new notifications from those older than a day", () => {
  const items = [notification(3), notification(2, { createdAt: ago(23) }), notification(1, { createdAt: ago(25) })];
  const { fresh, earlier } = splitByAge(items, Date.now());
  expect([fresh.map((n) => n.id), earlier.map((n) => n.id)]).toEqual([[3, 2], [1]]);
});

describe("NotificationStore", () => {
  const opened = async (...args: Parameters<typeof createNotifications>) => {
    const setup = createNotifications(...args);
    setup.counts.connectionChanged(true);
    setup.store.open();
    await settle();
    return { ...setup, shown: () => setup.store.list.items.map((n) => n.id) };
  };
  it("puts new ones on top and replaces the older line about the same post", async () => {
    const { emit, shown } = await opened([notification(3, { href: "/posts/1" }), notification(2, { href: "/posts/2" })]);
    const event = { type: "notification.new" as const, notification: notification(9, { href: "/posts/2", otherCount: 1 }) };
    emit(event);
    emit(event);
    expect(shown()).toEqual([9, 3]);
  });
  it("keeps reactions to different comments apart, and asks the server about replies", async () => {
    const reaction = { kind: "comment_reaction" as const, href: "/posts/1" };
    const { emit, shown, repository } = await opened([notification(3, { ...reaction, excerpt: "one" }), notification(2, { kind: "comment_reply", href: "/posts/1" })]);
    emit({ type: "notification.new", notification: notification(9, { ...reaction, excerpt: "two" }) });
    expect([shown(), repository.latest.mock.calls.length]).toEqual([[9, 3, 2], 1]);
    emit({ type: "notification.new", notification: notification(10, { kind: "comment_reply", href: "/posts/1" }) });
    expect(repository.latest).toHaveBeenCalledTimes(2);
  });
  it("marks one as read once, and takes marking everything back when the server refuses", async () => {
    const setup = await opened([notification(2), notification(1), notification(0, { isRead: true })], { markAllRead: async () => { throw new Error("cut off"); } }, 2);
    const isRead = () => setup.store.list.items.map((n) => n.isRead);
    setup.store.read(setup.store.list.items[0]);
    setup.store.read(setup.store.list.items[0]);
    expect([isRead(), setup.counts.current.value.notifications, setup.repository.markRead.mock.calls]).toEqual([[true, false, true], 1, [[2]]]);
    const answer = setup.store.readAll();
    expect([isRead(), setup.counts.current.value.notifications]).toEqual([[true, true, true], 0]);
    expect(await answer).toBe(false);
    expect(isRead()).toEqual([true, false, true]);
  });
  it("follows another tab in which everything was read, and loads again after a reconnect", async () => {
    const { emit, store, repository } = await opened([notification(1)], {}, 1);
    emit({ type: "counts", counts: { notifications: 0, messages: 0, friendRequests: 0 } });
    expect(store.list.items[0].isRead).toBe(true);
    store.connectionChanged(false);
    store.connectionChanged(true);
    expect(repository.latest.mock.calls.length).toBeGreaterThan(1);
  });
});

describe("screens", () => {
  let screen: ReturnType<typeof renderSignedIn>;
  beforeEach(() => messages.dismiss());
  afterEach(() => screen.dispose());

  it("menu: opens, moves with the arrow keys, and follows a row", async () => {
    const setup = createNotifications([notification(2), notification(1, { createdAt: ago(30) })], {}, 2);
    const isOpen = mutableStateOf(false);
    const preload = vi.fn(async () => {});
    screen = renderSignedIn(() => HeaderPopup(
      { icon: "", title: "Notifications", buttonLabel: "Notifications, 2 unread", unread: 2, isOpen, preload }, () => NotificationsPanel({ ...setup, popup: isOpen }),
    ));
    vi.spyOn(screen.router, "navigate").mockImplementation(() => undefined);
    await settle();
    const find = <E extends HTMLElement>(selector: string) => screen.container.querySelector<E>(selector)!;
    const button = find("[aria-label='Notifications, 2 unread']");
    button.dispatchEvent(new Event("focusin", { bubbles: true }));
    expect(preload).toHaveBeenCalled();
    button.click();
    await settle();
    await settle();
    setup.emit({ type: "notification.new", notification: notification(6) });
    flushSync();
    const rows = [...screen.container.querySelectorAll<HTMLElement>("[data-popup-row]")];
    expect([...screen.container.querySelectorAll("h3")].map((h) => h.textContent)).toEqual(["New", "Earlier"]);
    expect(find("[role=dialog]").contains(document.activeElement)).toBe(true);
    document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    expect([document.activeElement, rows[0].getAttribute("href")]).toEqual([rows[0], "/posts/6"]);
    rows[0].click();
    flushSync();
    expect([find("[role=dialog]"), setup.repository.markRead.mock.lastCall]).toEqual([null, [6]]);
  });

  it("page: a row can be removed or marked as read from its menu, and removing can be undone", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} })); // no animations
    const setup = createNotifications([notification(2), notification(1)], {}, 2);
    setup.counts.connectionChanged(true);
    screen = renderSignedIn(() => NotificationsScreen(setup));
    await settle();
    await settle();
    const rows = () => [...screen.container.querySelectorAll<HTMLElement>("[data-popup-row]")].map((row) => row.getAttribute("href"));
    const menus = () => [...screen.container.querySelectorAll<HTMLElement>("[aria-label='Options for this notification'][aria-haspopup]")];
    const choose = async (menu: HTMLElement, label: string) => {
      menu.click();
      await settle();
      [...screen.container.querySelectorAll<HTMLElement>("[role=menuitem]")].find((item) => item.textContent === label)!.click();
      await settle(20);
    };
    await choose(menus()[1], "Mark as read");
    expect([setup.repository.markRead.mock.calls, setup.counts.current.value.notifications]).toEqual([[[1]], 1]);
    await choose(menus()[0], "Remove notification");
    await vi.waitFor(() => expect(rows()).toEqual(["/posts/1"]));
    expect([messages.current.value?.text, setup.repository.setDismissed.mock.lastCall, setup.counts.current.value.notifications]).toEqual(["Notification removed.", [2, true], 0]);
    messages.current.value!.action!.onClick();
    await settle();
    expect([rows(), setup.repository.setDismissed.mock.lastCall, setup.counts.current.value.notifications]).toEqual([["/posts/2", "/posts/1"], [2, false], 1]);
    vi.unstubAllGlobals();
  });

  it("page: marks everything as read, and explains a refusal", async () => {
    let online = false;
    const setup = createNotifications([notification(1)], { markAllRead: async () => { if (!online) throw new Error("cut off"); } }, 1);
    screen = renderSignedIn(() => NotificationsScreen(setup));
    await settle();
    await settle();
    const button = () => [...screen.container.querySelectorAll("button")].find((b) => b.textContent === "Mark all as read");
    button()!.click();
    await settle();
    expect([messages.current.value?.text, Boolean(button())]).toEqual(["That did not work. Try again in a moment.", true]);
    online = true;
    button()!.click();
    await settle();
    expect(button()).toBeUndefined();
  });

  it("page: shows an empty state, or an error that can be retried", async () => {
    let online = false;
    const setup = createNotifications([], { latest: vi.fn(async () => { if (!online) throw new Error("cut off"); return { items: [], nextCursor: null }; }) });
    screen = renderSignedIn(() => NotificationsScreen(setup));
    await settle();
    await settle();
    expect(screen.container.querySelector("[role=alert]")).not.toBeNull();
    online = true;
    screen.container.querySelector<HTMLElement>("[role=alert] button")!.click();
    await settle();
    expect(screen.container.textContent).toContain("No notifications yet");
  });
});
