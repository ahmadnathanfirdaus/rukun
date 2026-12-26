import { flushSync } from "compose-typescript";
import type { Group, ManagedMember, PostReport } from "rukun-contract";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ReportClosedError, groupChanges, type GroupCareRepository, type SavedView, type SavedViewStorage } from "../src/domain/communities/groups/group-care.ts";
import { savedViewStorage } from "../src/data/communities/groups/saved-view-storage.ts";
import { GroupCareScreen, parseCareTab, type CareTab } from "../src/presentation/communities/groups/care/group-care-screen.ts";
import { GroupCareViewModel } from "../src/presentation/communities/groups/care/group-care-view-model.ts";
import { mocked } from "./messages-fakes.ts";
import { renderSignedIn, settle, summary } from "./support.ts";

const group = (more: Partial<Group> = {}): Group => ({
  id: 7, slug: "bikes", name: "Evening Rides", coverUrl: "/g.svg", isPrivate: false, category: "sports", memberCount: 3, membership: "admin", accent: "green",
  description: "Riding together", createdAt: "2025-01-02T00:00:00Z", postsPerDay: 1.5, friendsInGroup: [], canRead: true, ...more,
});
const member = (id: number, more: Partial<ManagedMember> = {}): ManagedMember => ({
  person: summary(id), isAdmin: false, joinedAt: "2026-01-02T00:00:00Z", postCount: id, lastPostAt: null, reportCount: 0, ...more,
});
const report = (id: number, postId = id): PostReport => ({
  id, postId, excerpt: `Words of ${postId}`, author: summary(3), reporter: summary(4), reason: "spam", note: "", status: "open", createdAt: new Date().toISOString(), handledBy: null, handledAt: null,
});
const page = <T>(items: T[]) => ({ items, nextCursor: null });
const fakeCare = (more: Partial<GroupCareRepository> = {}) => mocked<GroupCareRepository>({
  update: async () => ({ outcome: "ok", value: null }),
  members: async (_slug, { page: at, pageSize }) => ({ items: [member(1, { isAdmin: true }), member(2), member(3)], page: at, pageSize, totalItems: 3 }),
  setAdmin: async (_slug, ids) => ({ ids: [...ids] }),
  removeMembers: async (_slug, ids) => ({ ids: [...ids] }),
  reports: async (_slug, isOpen) => page(isOpen ? [report(1), report(2, 1), report(3)] : []),
  openReports: async () => 3,
  decide: async (_slug, id, status) => ({ ...report(id), status }),
  log: async () => page([{ id: 1, kind: "member_removed" as const, actor: summary(1), subject: summary(9), createdAt: "2026-12-01T10:00:00Z" }]),
  ...more,
});
const memoryViews = (views: SavedView[] = []): SavedViewStorage => ({ read: () => views, write: (next) => { views = [...next]; } });

let screen: ReturnType<typeof renderSignedIn> | null = null;
afterEach(() => screen?.dispose());
const setup = (care = fakeCare(), found: Group | null = group(), views = memoryViews()) => {
  const notify = vi.fn();
  return { care, notify, views, vm: new GroupCareViewModel({ slug: "bikes", groups: { find: async () => found }, care, views, notify }) };
};
const open = async (tab: CareTab, setupResult = setup()) => {
  screen = renderSignedIn(() => GroupCareScreen(setupResult.vm, "bikes", tab), `/groups/bikes/manage?tab=${tab}`);
  await settle();
  await settle();
  return setupResult;
};
const text = () => screen!.container.textContent!;
const button = (label: string) => [...screen!.container.querySelectorAll("button")].find((b) => (b.getAttribute("aria-label") ?? b.textContent) === label)!;

describe("looking after a group", () => {
  it("is only for its admins", async () => {
    await open("members", setup(fakeCare(), group({ membership: "member" })));
    expect(text()).toContain("Halaman ini untuk admin grup");
    expect(parseCareTab("everything")).toBe("members");
  });

  it("lists the members in the order the address says, and asks before somebody has to go", async () => {
    const { care, notify } = await open("members");
    expect(care.members.mock.lastCall!.slice(0, 2)).toEqual(["bikes", { search: "", role: "all", sort: "joined", descending: true, page: 1, pageSize: 20 }]);
    expect(text()).toContain("Person 2");
    // Nobody removes themselves by accident.
    expect([button("Pilihan untuk Person 1"), button("Pilihan untuk Person 2") !== undefined]).toEqual([undefined, true]);
    button("Pilihan untuk Person 2").click();
    flushSync();
    [...screen!.container.querySelectorAll<HTMLElement>("[role=menuitem]")].find((i) => i.textContent === "Keluarkan dari grup")!.click();
    flushSync();
    expect([text().includes("Keluarkan Person 2?"), care.removeMembers.mock.calls.length]).toEqual([true, 0]);
    [...screen!.container.querySelectorAll<HTMLElement>("dialog[open] button")].find((b) => b.textContent === "Keluarkan dari grup")!.click();
    await settle();
    expect([care.removeMembers.mock.lastCall, notify.mock.lastCall]).toEqual([["bikes", [2]], ["members_removed"]]);
  });

  it("changes everybody who matches, also those on pages that were never loaded", async () => {
    const many = Array.from({ length: 130 }, (_, i) => member(i + 1));
    const { vm, care } = setup(fakeCare({
      members: async (_slug, { page: at, pageSize }) => ({ items: many.slice((at - 1) * pageSize, at * pageSize), page: at, pageSize, totalItems: many.length }),
    }));
    vm.showMembers({ search: "", role: "member", sort: "name", descending: false, page: 1, pageSize: 20 });
    await settle();
    vm.setAdmin("all", true);
    await settle();
    await settle();
    expect(care.setAdmin.mock.lastCall![1]).toHaveLength(130);
  });

  it("closes all reports about a post with one decision, and says when another admin was faster", async () => {
    const { vm, care, notify } = await open("reports");
    expect(text()).toContain("Words of 1");
    button("Hapus kiriman").click();
    await settle();
    expect([care.decide.mock.lastCall, vm.openReports.items.map((r) => r.id), notify.mock.lastCall]).toEqual([["bikes", 1, "removed"], [3], ["report_removed"]]);
    care.decide.mockRejectedValueOnce(new ReportClosedError());
    vm.decide(vm.openReports.items[0]!, "kept");
    await settle();
    expect([vm.openReports.items.length, notify.mock.lastCall]).toEqual([0, ["report_was_closed"]]);
  });

  it("tells what happened", async () => {
    await open("history");
    expect(text()).toContain("Person 1 mengeluarkan Person 9");
  });

  it("only sends what was changed, and shows what the server did not accept at its field", async () => {
    const before = group();
    expect(groupChanges(before, { name: " Evening Rides ", description: "Riding together", accent: null })).toEqual({ accent: null });
    const { care } = await open("details", setup(fakeCare({ update: async () => ({ outcome: "invalid", errors: { name: "taken" } }) })));
    const name = screen!.container.querySelector<HTMLInputElement>("[name=name]")!;
    name.value = "Morning Rides";
    name.dispatchEvent(new Event("input", { bubbles: true }));
    flushSync();
    button("Simpan perubahan").click();
    screen!.container.querySelector("form")!.dispatchEvent(new Event("submit", { cancelable: true }));
    await settle();
    expect(care.update.mock.lastCall).toEqual(["bikes", { name: "Morning Rides" }]);
    expect([name.getAttribute("aria-invalid"), text().includes("Sudah dipakai. Coba yang lain.")]).toEqual(["true", true]);
  });
});

describe("saved views", () => {
  it("keep one arrangement per name", () => {
    const { vm, views } = setup();
    vm.saveView(" Mine ", { sort: 1 });
    vm.saveView("mine", { sort: 2 });
    vm.saveView("  ", {});
    expect(views.read().map(({ name, view }) => [name, view])).toEqual([["Mine", { sort: 2 }]]);
    vm.removeView(vm.savedViews[0]!.id);
    expect(views.read()).toEqual([]);
  });
  it("survive damaged storage", () => {
    localStorage.setItem("rukun-member-views", '[{"id":1},{"id":"a","name":"Mine","view":{}}]');
    expect(savedViewStorage.read()).toEqual([{ id: "a", name: "Mine", view: {} }]);
    localStorage.setItem("rukun-member-views", "{");
    expect(savedViewStorage.read()).toEqual([]);
    localStorage.clear();
  });
});
