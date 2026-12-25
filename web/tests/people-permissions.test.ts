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
    expect(["Kamera", "Mikrofon", "Lokasi", "Notifikasi"].map(status)).toEqual(["Diizinkan", "Belum diizinkan", "Belum diizinkan", "Belum diizinkan"]);
    expect(item("Mikrofon").textContent).toContain("pesan suara");
    expect([item("Kamera").querySelector("button"), permissions.asked]).toEqual([null, []]);
    await ask("Mikrofon");
    expect([permissions.asked, status("Mikrofon")]).toEqual([["microphone"], "Diizinkan"]);
  });

  it("explains what to do after a refusal, and follows the settings of the browser", async () => {
    const permissions = await open();
    permissions.answer("geolocation", "dismissed");
    await ask("Lokasi");
    expect([status("Lokasi"), item("Lokasi").textContent!.includes("Anda bisa mencobanya lagi")]).toEqual(["Belum diizinkan", true]);
    permissions.answer("geolocation", "denied");
    await ask("Lokasi");
    expect([status("Lokasi"), item("Lokasi").querySelector("button")]).toEqual(["Diblokir", null]);
    expect(item("Lokasi").textContent).toContain("ikon di sebelah alamat situs");
    permissions.set("geolocation", "granted");
    await settle(10);
    expect(status("Lokasi")).toBe("Diizinkan");
  });

  it("says why something is not supported", async () => {
    await open({ notifications: "unsupported" });
    expect([status("Notifikasi"), item("Notifikasi").querySelector("button")]).toEqual(["Belum tersedia", null]);
    expect(item("Notifikasi").textContent).toContain("tambahkan Rukun ke layar utama");
    screen!.dispose();
    restoreBrowser();
    await open({}, { insecure: true });
    expect([status("Kamera"), item("Kamera").textContent!.includes("https")]).toEqual(["Tidak didukung", true]);
  });
});
