import { afterEach, describe, expect, it } from "vitest";
import { createFakePermissions, restoreBrowser, type FakePermissionsOptions } from "compose-typescript/permissions/testing";
import type { PermissionName, PermissionStatus } from "compose-typescript/permissions";
import { PermissionsScreen } from "../src/presentation/people/permissions-screen.ts";
import { renderSignedIn, settle } from "./support.ts";

let screen: ReturnType<typeof renderSignedIn> | null = null;
afterEach(() => {
  screen?.dispose();
  screen = null;
  restoreBrowser();
});
const open = async (initial: Partial<Record<PermissionName, PermissionStatus>> = {}, options?: FakePermissionsOptions) => {
  const permissions = createFakePermissions(initial, options);
  screen = renderSignedIn(PermissionsScreen, "/settings/permissions");
  await settle(10);
  return permissions;
};
const item = (title: string) => [...screen!.container.querySelectorAll("li")].find((li) => li.textContent!.startsWith(title))!;
const status = (title: string) => item(title).querySelector("[role=status]")!.textContent;
const ask = async (title: string) => {
  item(title).querySelector("button")!.click();
  await settle(10);
};

describe("permissions page", () => {
  it("lists what Rukun uses and why, and asks for one thing at a time", async () => {
    const permissions = await open({ camera: "granted" });
    expect(["Camera", "Microphone", "Location", "Notifications"].map(status)).toEqual(["Allowed", "Not allowed yet", "Not allowed yet", "Not allowed yet"]);
    expect(item("Microphone").textContent).toContain("voice messages");
    expect([item("Camera").querySelector("button"), permissions.asked]).toEqual([null, []]);
    await ask("Microphone");
    expect([permissions.asked, status("Microphone")]).toEqual([["microphone"], "Allowed"]);
  });

  it("explains what to do after a refusal, and follows the settings of the browser", async () => {
    const permissions = await open();
    permissions.answer("geolocation", "dismissed");
    await ask("Location");
    expect([status("Location"), item("Location").textContent!.includes("You can try again")]).toEqual(["Not allowed yet", true]);
    permissions.answer("geolocation", "denied");
    await ask("Location");
    expect([status("Location"), item("Location").querySelector("button")]).toEqual(["Blocked", null]);
    expect(item("Location").textContent).toContain("icon next to the address of the site");
    permissions.set("geolocation", "granted");
    await settle(10);
    expect(status("Location")).toBe("Allowed");
  });

  it("says why something is not supported", async () => {
    await open({ notifications: "unsupported" });
    expect([status("Notifications"), item("Notifications").querySelector("button")]).toEqual(["Not available yet", null]);
    expect(item("Notifications").textContent).toContain("add Rukun to the home screen");
    screen!.dispose();
    restoreBrowser();
    await open({}, { insecure: true });
    expect([status("Camera"), item("Camera").textContent!.includes("https")]).toEqual(["Not supported", true]);
  });
});
