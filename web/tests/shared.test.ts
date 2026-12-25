import { describe, expect, it, vi } from "vitest";
import { SessionViewModel } from "../src/presentation/shell/session-view-model.ts";
import { Avatar, PersonLink } from "../src/presentation/shared/avatar.ts";
import { me, renderSignedIn, settle, summary } from "./support.ts";

describe("SessionViewModel", () => {
  const create = (repository: object) => {
    const connection = { connect: vi.fn(), disconnect: vi.fn() };
    return { connection, vm: new SessionViewModel(repository as never, connection, async () => {}) };
  };
  it("connects only while someone is signed in", async () => {
    const { vm, connection } = create({ me: async () => null, signInAsDemo: async () => ({ outcome: "ok", me }) });
    vm.check();
    await settle();
    expect([vm.status.value, connection.connect.mock.calls.length]).toEqual(["signed_out", 0]);
    await vm.signInAsDemo();
    expect([vm.status.value, vm.me.value?.id, connection.connect.mock.calls.length]).toEqual(["signed_in", 1, 1]);
  });
  it("tells an unreachable server apart from being signed out", async () => {
    const { vm } = create({ me: async () => { throw new Error("cut off"); } });
    vm.check();
    await settle();
    expect(vm.status.value).toBe("unreachable");
  });
});

it("links names to profiles", () => {
  const screen = renderSignedIn(() => { Avatar(summary(5)); PersonLink(summary(5)); });
  expect(screen.container.querySelector("a")!.getAttribute("href")).toBe("/person.5");
  expect(screen.container.querySelector("img")!.getAttribute("alt")).toBe("");
  screen.dispose();
});
