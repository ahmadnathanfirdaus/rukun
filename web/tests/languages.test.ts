import type { EventDetail } from "rukun-contract";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SignInResult } from "../src/domain/session/session.ts";
import { deviceSettings } from "../src/di/device.ts";
import { SignInScreen } from "../src/presentation/auth/sign-in-screen.ts";
import { formatRupiah, priceLabel } from "../src/presentation/communities/marketplace/price.ts";
import { formatSpan } from "../src/presentation/communities/dates.ts";
import { formatSectionTime } from "../src/presentation/messages/section-time.ts";
import { AppHeader } from "../src/presentation/shell/app-header.ts";
import { startAddress } from "../src/presentation/shell/start-address.ts";
import auth from "../src/resources/auth/values-id/strings.json";
import marketplace from "../src/resources/communities/marketplace/values-id/strings.json";
import { addressIn, LOCALES } from "../src/resources/locales.ts";
import shell from "../src/resources/shell/values-id/strings.json";
import { me, renderSignedIn, settle } from "./support.ts";

afterEach(() => { deviceSettings.change({ language: null }); });

describe("addresses", () => {
  const at = (address: string) => {
    const { pathname, search, hash } = new URL(address, "https://rukun.example");
    return { pathname, search, hash };
  };
  it("have no prefix in English, which is the default", () => {
    expect(LOCALES).toEqual(["en", "id"]);
    expect([addressIn("/friends", "en"), addressIn("/friends", "id"), addressIn("/", "id")]).toEqual(["/friends", "/id/friends", "/id"]);
  });
  it("open in the language that was chosen on this device, unless they name one", () => {
    expect([startAddress(at("/"), "id"), startAddress(at("/search?q=tea#top"), "id"), startAddress(at("/ida.sari"), "id")]).toEqual(["/id", "/id/search?q=tea#top", "/id/ida.sari"]);
    expect([startAddress(at("/id/friends"), "id"), startAddress(at("/id"), "en"), startAddress(at("/friends"), "en"), startAddress(at("/friends"), null)]).toEqual([null, null, null, null]);
  });
});

describe("Indonesian", () => {
  const show = () => {
    const signIn = vi.fn(async (): Promise<SignInResult> => ({ outcome: "unavailable" }));
    return renderSignedIn(() => SignInScreen({ signIn, signInAsDemo: signIn, register: signIn, signInWithPasskey: vi.fn() }), "/id");
  };

  it("is spoken by the sign-in page, also where a ViewModel speaks", async () => {
    const screen = show();
    document.documentElement.lang = "id";
    try {
      expect(screen.container.textContent).toContain(auth.tagline);
      [...screen.container.querySelectorAll("button")].find((b) => b.textContent === auth.demo)!.click();
      await settle();
      expect(screen.container.querySelector("[role=alert]")!.textContent).toContain(auth.unavailable);
    } finally {
      document.documentElement.lang = "";
      screen.dispose();
    }
  });

  it("is one link away on the sign-in page, and remembered", async () => {
    const screen = renderSignedIn(() => SignInScreen({ signIn: vi.fn(), signInAsDemo: vi.fn(), register: vi.fn(), signInWithPasskey: vi.fn() }), "/");
    const link = screen.container.querySelector<HTMLAnchorElement>("a[hreflang=id]")!;
    expect([link.getAttribute("href"), link.textContent]).toEqual(["/id", "Bahasa Indonesia"]);
    link.click();
    await settle();
    expect([location.pathname, deviceSettings.current.value.language, screen.container.textContent!.includes(auth.tagline)]).toEqual(["/id", "id", true]);
    screen.dispose();
  });

  it("names the parts of the app, and links to pages in the same language", () => {
    const screen = renderSignedIn(() => AppHeader(me), "/id/groups");
    const links = [...screen.container.querySelectorAll("nav a")];
    expect(links.map((a) => a.getAttribute("aria-label"))).toEqual([shell.nav_home, shell.nav_friends, shell.nav_marketplace, shell.nav_groups, shell.nav_events]);
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["/id", "/id/friends", "/id/marketplace", "/id/groups", "/id/events"]);
    screen.dispose();
  });

  it("writes numbers, dates, and times its own way", () => {
    const event: Pick<EventDetail, "startsAt" | "endsAt"> = { startsAt: new Date(2026, 2, 12, 7).toISOString(), endsAt: null };
    expect([formatRupiah(1_500_000, "id"), formatRupiah(1_500_000, "en")].map((price) => price.replace(/\s/g, " "))).toEqual(["Rp 1.500.000", "Rp 1,500,000"]);
    expect(formatSpan(event.startsAt, event.endsAt, "id")).toBe(new Intl.DateTimeFormat("id", { dateStyle: "full", timeStyle: "short" }).format(new Date(event.startsAt)));
    expect(formatSectionTime(event.startsAt, "id", false)).toBe("07.00");
    const screen = renderSignedIn(() => { document.title = priceLabel(0, "id"); }, "/id");
    expect(document.title).toBe(marketplace.listing_free);
    screen.dispose();
  });
});
