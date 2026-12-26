import { flushSync } from "compose-typescript";
import { HttpError, createHttpClient } from "compose-typescript/network";
import type { Group, GroupMember, GroupMembership } from "rukun-contract";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createGroupApiRepository } from "../src/data/communities/groups/group-api-repository.ts";
import { OnlyAdminError, withMembership, type GroupRepository } from "../src/domain/communities/groups/group.ts";
import GroupPage from "../src/presentation/pages/groups/[slug].ts";
import GroupsPage from "../src/presentation/pages/groups/index.ts";
import { GroupShortcuts } from "../src/presentation/communities/seams.ts";
import { messages } from "../src/presentation/shell/locals.ts";
import { loadParts, renderSignedIn, settle, summary } from "./communities-support.ts";

const { repository, feed } = vi.hoisted(() => ({ repository: {} as Record<string, unknown>, feed: vi.fn() }));
vi.mock("../src/di/communities.ts", () => ({ groups: repository, events: {}, listings: {} }));
vi.mock("../src/presentation/posts/post-feed.ts", () => ({ PostFeed: feed }));

const group = (more: Partial<Group> = {}): Group => ({
  id: 7, slug: "bikes", name: "Evening Rides", coverUrl: "/g.svg", isPrivate: false, category: "sports", memberCount: 10, membership: "none",
  description: "Riding together", createdAt: "2025-01-02T00:00:00Z", postsPerDay: 1.5, friendsInGroup: [summary(3), summary(4)], accent: null, canRead: true, ...more,
});
const member = (id: number, more: Partial<GroupMember> = {}): GroupMember => ({ person: summary(id), isAdmin: false, joinedAt: `2025-01-0${id}T00:00:00Z`, ...more });
const page = <T>(items: T[]) => ({ items, nextCursor: null });

const use = (fake: Partial<GroupRepository>) => {
  for (const name of Object.keys(repository)) delete repository[name];
  Object.assign(repository, { mine: async () => page([]), discover: async () => page([]), members: async () => page([]), requests: async () => [], ...fake });
};
const openGroup = async (found: Group | null, tab = "discussion", fake: Partial<GroupRepository> = {}) => {
  use({ find: async () => found, ...fake });
  const screen = renderSignedIn(() => GroupPage({ params: { slug: "bikes" }, locale: "en", data: undefined }), `/groups/bikes?tab=${tab}`);
  await settle();
  const button = (label: string) => [...screen.container.querySelectorAll<HTMLButtonElement>("button")]
    .find((b) => (b.getAttribute("aria-label") ?? b.textContent) === label);
  const click = (label: string) => { button(label)!.click(); flushSync(); };
  const open = (tab: string) => [...screen.container.querySelectorAll<HTMLAnchorElement>("nav a")].find((a) => a.textContent === tab)!.click();
  return { ...screen, button, click, open, text: () => screen.container.textContent! };
};
/** A request that is answered by hand. */
const pending = <T>() => {
  let answer!: (value: T) => void, refuse!: () => void;
  const promise = new Promise<T>((done, fail) => { answer = done; refuse = () => fail(new Error("cut off")); });
  return { promise, answer, refuse };
};

beforeAll(loadParts);
beforeEach(() => { feed.mockClear(); messages.dismiss(); });

describe("membership", () => {
  it("only counts real members and opens or closes a private group", () => {
    const closed = group({ isPrivate: true, canRead: false });
    expect(withMembership(closed, "requested")).toMatchObject({ memberCount: 10, canRead: false });
    expect(withMembership(closed, "member")).toMatchObject({ memberCount: 11, canRead: true });
    expect(withMembership(group({ membership: "admin" }), "none")).toMatchObject({ memberCount: 9, canRead: true });
  });

  it("joins at once and starts a feed with a composer", async () => {
    const reply = pending<GroupMembership>();
    const screen = await openGroup(group(), "discussion", { join: () => reply.promise });
    expect(feed.mock.lastCall![0].composer).toBeUndefined();
    screen.click("Join");
    expect(screen.text()).toContain("11 members");
    expect(screen.button("Joined")).toBeDefined();
    expect(feed.mock.lastCall![0].composer).toEqual({ groupSlug: "bikes" });
    reply.answer("member");
    await settle();
    expect(screen.text()).toContain("11 members");
    screen.dispose();
  });

  it("takes joining back when the server fails", async () => {
    const screen = await openGroup(group(), "discussion", { join: async () => { throw new Error("cut off"); } });
    screen.click("Join");
    await settle();
    expect(screen.button("Join")).toBeDefined();
    expect(screen.text()).toContain("10 members");
    expect(messages.current.value!.text).toContain("That did not work");
    screen.dispose();
  });

  it("asks before leaving, and explains when the only admin cannot leave", async () => {
    const leave = vi.fn(async () => { throw new OnlyAdminError(); });
    const screen = await openGroup(group({ membership: "admin" }), "discussion", { leave });
    screen.click("Admin");
    screen.click("Leave group");
    expect(leave).not.toHaveBeenCalled();
    expect(screen.text()).toContain("Leave Evening Rides?");
    screen.click("Leave group");
    await settle();
    await settle();
    expect(leave).toHaveBeenCalledWith("bikes");
    expect(screen.button("Admin")).toBeDefined();
    expect(messages.current.value!.text).toContain("only admin of this group");
    screen.dispose();
  });
});

describe("group page", () => {
  it("explains a private group instead of showing its posts and members", async () => {
    const members = vi.fn(async () => page<GroupMember>([]));
    const screen = await openGroup(group({ isPrivate: true, canRead: false }), "discussion", { members, join: async () => "requested" });
    expect(screen.text()).toContain("This group is for members only");
    expect(feed).not.toHaveBeenCalled();
    screen.click("Ask to join");
    await settle();
    expect(screen.text()).toContain("Your request has been sent");
    expect(screen.text()).toContain("10 members");
    screen.open("Members");
    await settle();
    expect(location.search).toBe("?tab=members");
    expect(screen.text()).toContain("This group is for members only");
    expect(members).not.toHaveBeenCalled();
    screen.open("About");
    await settle();
    expect(screen.text()).toContain("Riding together");
    screen.dispose();
  });

  it("lists admins before members", async () => {
    const screen = await openGroup(group(), "members", { members: async () => page([member(3, { isAdmin: true }), member(2)]) });
    await settle();
    const rows = [...screen.container.querySelectorAll("ul[aria-label=Members] > li")].map((li) => li.textContent!.slice(0, 8));
    expect(rows).toEqual(["Admins", "Person 3", "Members", "Person 2"]);
    screen.dispose();
  });

  it("loads more members with a button, and tries again after a failure", async () => {
    const cursors: (string | null)[] = [];
    const members = vi.fn(async (_slug: string, cursor: string | null) => {
      cursors.push(cursor);
      if (cursors.length === 2) throw new Error("cut off");
      return cursor ? page([member(4)]) : { items: [member(2), member(3)], nextCursor: "3_3" };
    });
    const screen = await openGroup(group(), "members", { members });
    await settle();
    screen.click("Load more");
    await settle();
    expect(screen.text()).toContain("This did not load");
    screen.click("Try again");
    await settle();
    expect(cursors).toEqual([null, "3_3", "3_3"]);
    expect(screen.text()).toContain("Person 4");
    expect([screen.text().includes("Person 2"), screen.button("Load more")]).toEqual([true, undefined]);
    screen.dispose();
  });

  it("says so when the group does not exist", async () => {
    const screen = await openGroup(null);
    expect(screen.text()).toContain("Group not found");
    screen.dispose();
  });
});

describe("requests to join", () => {
  const closed = group({ isPrivate: true, membership: "admin" });

  it("are only loaded for admins of private groups", async () => {
    const requests = vi.fn(async () => [member(5)]);
    for (const other of [group({ membership: "admin" }), group({ isPrivate: true, membership: "member" })]) {
      const screen = await openGroup(other, "members", { requests });
      expect(screen.text()).not.toContain("Requests to join");
      screen.dispose();
    }
    expect(requests).not.toHaveBeenCalled();
  });

  it("approves at once, and declines after a question", async () => {
    const approve = vi.fn(async () => {}), decline = vi.fn(async () => {});
    const screen = await openGroup(closed, "members", { requests: async () => [member(5), member(6)], members: async () => page([member(2)]), approve, decline });
    await settle();
    screen.click("Approve Person 5");
    expect(screen.button("Approve Person 5")).toBeUndefined();
    expect(screen.text()).toContain("11 members");
    expect([...screen.container.querySelectorAll("ul")].at(-1)!.textContent).toContain("Person 5");
    screen.click("Decline Person 6");
    expect(decline).not.toHaveBeenCalled();
    expect(screen.text()).toContain("Decline the request from Person 6?");
    screen.click("Decline");
    expect(screen.text()).toContain("No requests are waiting");
    await settle();
    expect(screen.text()).toContain("11 members");
    expect([approve.mock.calls, decline.mock.calls]).toEqual([[["bikes", 5]], [["bikes", 6]]]);
    screen.dispose();
  });

  it("are counted on the tab, whichever one is open", async () => {
    const screen = await openGroup(closed, "about", { requests: async () => [member(5), member(6)] });
    await settle();
    const tab = () => screen.container.querySelector("nav a[href$='tab=members']")!;
    expect([tab().getAttribute("aria-label"), tab().textContent]).toEqual(["Members, 2 requests waiting", "Members2"]);
    screen.dispose();
  });

  it("puts a request back in its place when the answer does not arrive", async () => {
    const fail = async () => { throw new Error("cut off"); };
    const screen = await openGroup(closed, "members", { requests: async () => [member(5), member(6)], approve: fail, decline: fail });
    await settle();
    screen.click("Approve Person 5");
    screen.click("Decline Person 6");
    screen.click("Decline");
    expect(screen.text()).toContain("No requests are waiting");
    await settle();
    const names = [...screen.container.querySelectorAll("button")].map((b) => b.getAttribute("aria-label")).filter((l) => l?.startsWith("Approve"));
    expect(names).toEqual(["Approve Person 5", "Approve Person 6"]);
    expect(screen.text()).toContain("10 members");
    expect(messages.visible.value).toBe(true);
    screen.dispose();
  });
});

describe("groups page", () => {
  const open = async (url: string, fake: Partial<GroupRepository>) => {
    use(fake);
    const screen = renderSignedIn(() => GroupsPage(), url);
    await settle();
    return screen;
  };

  it("follows the category in the address", async () => {
    const discover = vi.fn(async (category: string | null) => page([group({ id: category ? 2 : 1, name: category ?? "all" })]));
    const screen = await open("/groups?category=food", { discover });
    expect(discover.mock.calls.map(([c]) => c)).toEqual(["food"]);
    [...screen.container.querySelectorAll<HTMLAnchorElement>("nav a")].find((a) => a.textContent === "Sports")!.click();
    await settle();
    await settle();
    expect(location.search).toBe("?category=sports");
    expect(discover.mock.lastCall![0]).toBe("sports");
    expect(screen.container.querySelector("li[aria-current]")!.textContent).toBe("Sports");
    screen.dispose();
  });

  it("checks the form, shows the answer of the server, and opens the new group", async () => {
    const create = vi.fn<GroupRepository["create"]>()
      .mockResolvedValueOnce({ outcome: "invalid", errors: { name: "taken" } })
      .mockResolvedValueOnce({ outcome: "ok", value: group({ slug: "new" }) });
    const screen = await open("/groups", { create });
    const click = (label: string) => { [...screen.container.querySelectorAll("button")].find((b) => b.textContent === label)!.click(); flushSync(); };
    const type = (selector: string, value: string) => {
      const field = screen.container.querySelector<HTMLInputElement>(selector)!;
      field.value = value;
      field.dispatchEvent(new Event(field.localName === "select" ? "change" : "input", { bubbles: true }));
    };
    const submit = async () => { screen.container.querySelector("form")!.dispatchEvent(new Event("submit", { cancelable: true })); await settle(); };
    click("Create group");
    await settle();
    await submit();
    expect(create).not.toHaveBeenCalled();
    expect(screen.container.querySelectorAll("[aria-invalid=true]").length).toBe(2);
    type("[name=name]", " Morning Coffee ");
    type("select", "food");
    await submit();
    expect(create.mock.lastCall![0]).toEqual({ name: "Morning Coffee", description: "", isPrivate: false, category: "food" });
    expect(screen.container.textContent).toContain("Already taken");
    type("[name=name]", "Evening Coffee");
    await submit();
    expect(location.pathname).toBe("/groups/new");
    screen.dispose();
  });

  it("asks before a half-filled form is lost", async () => {
    const screen = await open("/groups", {});
    const dialog = () => screen.container.querySelector<HTMLDialogElement>("dialog[aria-label='Create group']")!;
    const click = (label: string) => {
      [...screen.container.querySelectorAll("button")].find((b) => (b.getAttribute("aria-label") ?? b.textContent) === label)!.click();
      flushSync();
    };
    click("Create group");
    await settle();
    const name = screen.container.querySelector<HTMLInputElement>("[name=name]")!;
    name.value = "Coffee";
    name.dispatchEvent(new Event("input", { bubbles: true }));
    click("Close");
    expect(screen.container.textContent).toContain("Discard what you wrote?");
    click("Keep writing");
    expect([dialog().open, name.value]).toEqual([true, "Coffee"]);
    click("Close");
    click("Discard");
    expect(dialog().open).toBe(false);
    click("Create group");
    click("Close");
    expect(dialog().open).toBe(false);
    screen.dispose();
  });

  it("moves a joined group into the own list", async () => {
    const screen = await open("/groups", { discover: async () => page([group()]), join: async () => "member" });
    [...screen.container.querySelectorAll("button")].find((b) => b.textContent === "Join")!.click();
    await settle();
    expect(screen.container.querySelector("nav[aria-label='Your groups']")!.textContent).toContain("Evening Rides");
    screen.dispose();
  });
});

it("shows own groups on the home page, and nothing when loading fails", async () => {
  use({ mine: async () => page([group()]) });
  const shown = renderSignedIn(() => GroupShortcuts());
  await settle();
  expect(shown.container.querySelector("a[href='/groups/bikes']")).not.toBeNull();
  shown.dispose();
  use({ mine: async () => { throw new Error("cut off"); } });
  const hidden = renderSignedIn(() => GroupShortcuts());
  await settle();
  expect(hidden.container.textContent).toBe("");
  hidden.dispose();
});

describe("group repository", () => {
  const answering = (status: number, body: unknown = {}) => {
    const fetch = vi.fn(async (_url: string, _init: RequestInit) => Response.json(body, { status }));
    return { fetch, groups: createGroupApiRepository(createHttpClient({ baseUrl: "", retries: 0, fetch })) };
  };
  it("translates answers of the server", async () => {
    expect(await answering(404).groups.find("x")).toBeNull();
    await expect(answering(500).groups.find("x")).rejects.toBeInstanceOf(HttpError);
    await expect(answering(403).groups.leave("x")).rejects.toBeInstanceOf(OnlyAdminError);
    expect(await answering(422, { error: "invalid", fields: { name: "taken" } }).groups.create({} as never)).toEqual({ outcome: "invalid", errors: { name: "taken" } });
    expect(await answering(503).groups.create({} as never)).toEqual({ outcome: "unavailable" });
  });
  it("answers requests on their own address", async () => {
    const { groups, fetch } = answering(200);
    await groups.approve("coffee", 5);
    await groups.decline("coffee", 6);
    expect(fetch.mock.calls.map(([url, init]) => `${init.method} ${url}`)).toEqual(["PUT /api/groups/coffee/requests/5", "DELETE /api/groups/coffee/requests/6"]);
  });
});
