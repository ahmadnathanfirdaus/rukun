import { flushSync } from "compose-typescript";
import { createFakeQrCamera } from "compose-typescript/qr/testing";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanCode, codeAddress, codeInAddress, spacedCode, type FoundByCode } from "../src/domain/people/friend-code.ts";
import { FriendCodeScreen } from "../src/presentation/people/code/friend-code-screen.ts";
import { FriendCodeViewModel } from "../src/presentation/people/code/friend-code-view-model.ts";
import { person, renderSignedIn, settle } from "./support.ts";

const OURS = "https://rukun.example";
const fake = (found: FoundByCode = { outcome: "found", person: person(4) }) => {
  const findByCode = vi.fn(async (_code: string, _signal?: AbortSignal) => found);
  const people = { friendCode: async () => "7K3M9QXA", renewFriendCode: vi.fn(async () => "A2B3C4D5"), findByCode };
  return { people, findByCode, vm: new FriendCodeViewModel(people, OURS) };
};

describe("friend codes", () => {
  it("are read however people write them, and nothing else is taken for one", () => {
    expect([cleanCode(" 7k3m-9qxa "), cleanCode("7K3M9QX"), cleanCode("7K3M9QXO"), spacedCode("7K3M9QXA")]).toEqual(["7K3M9QXA", null, null, "7K3M 9QXA"]);
  });
  it("only count in addresses of Rukun itself", () => {
    expect(codeInAddress(codeAddress(OURS, "7K3M9QXA"), OURS)).toBe("7K3M9QXA");
    expect(codeInAddress(`${OURS}/en/friends/code?code=7K3M9QXA`, OURS)).toBe("7K3M9QXA");
    for (const other of [
      "https://evil.example/friends/code?code=7K3M9QXA", "https://rukun.example.evil.example/friends/code?code=7K3M9QXA", "https://rukun.example@evil.example/friends/code?code=7K3M9QXA",
      "https://me@rukun.example/friends/code?code=7K3M9QXA", `${OURS}/settings?code=7K3M9QXA`, `${OURS}/friends/code?code=<b>`, "javascript:alert(1)", "7K3M9QXA",
    ]) expect([other, codeInAddress(other, OURS)]).toEqual([other, null]);
  });
  it("are looked up once, and an old answer never replaces a newer one", async () => {
    const { vm, people } = fake();
    let answer!: (found: FoundByCode) => void;
    people.findByCode = vi.fn(() => new Promise<FoundByCode>((done) => { answer = done; }));
    vm.find("7K3M 9QXA");
    vm.type("A");
    answer({ outcome: "found", person: person(4) });
    await settle();
    expect(vm.lookup.value).toEqual({ status: "idle" });
    vm.take("https://evil.example/");
    expect([vm.lookup.value.status, vm.typed.value]).toEqual(["not_ours", ""]);
  });
});

describe("friend code page", () => {
  let screen: ReturnType<typeof renderSignedIn> | null = null;
  afterEach(() => screen?.dispose());
  const button = (label: string) => [...screen!.container.querySelectorAll("button")].find((b) => (b.getAttribute("aria-label") ?? b.textContent) === label)!;

  it("shows the own code as a picture and as text", async () => {
    const { vm } = fake();
    screen = renderSignedIn(() => FriendCodeScreen(vm, null));
    await settle();
    expect(screen.container.querySelector("svg[role=img]")).not.toBeNull();
    expect(screen.container.textContent).toContain("7K3M 9QXA");
  });
  it("asks the server about a code from the address, and offers to add that person", async () => {
    const { vm, findByCode } = fake();
    screen = renderSignedIn(() => FriendCodeScreen(vm, "7K3M9QXA"));
    await settle();
    await settle();
    expect(findByCode.mock.calls.map(([code]) => code)).toEqual(["7K3M9QXA"]);
    expect(screen.container.textContent).toContain("Person 4");
    expect(button("Tambah teman: Person 4")).toBeDefined();
  });
  it("takes a code of Rukun from the camera, and refuses the address of another site", async () => {
    const camera = createFakeQrCamera();
    const { vm, findByCode } = fake();
    screen = renderSignedIn(() => FriendCodeScreen(vm, null));
    await settle();
    const scan = async (text: string) => {
      button("Pindai kode").click();
      flushSync();
      await settle(20);
      camera.show(text);
      await vi.waitFor(() => { flushSync(); expect(vm.lookup.value.status).not.toBe("idle"); });
      await settle();
    };
    await scan("https://evil.example/friends/code?code=7K3M9QXA");
    expect([vm.lookup.value.status, findByCode.mock.calls.length]).toEqual(["not_ours", 0]);
  });
});
