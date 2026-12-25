import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { CompositionLocalProvider, createApp, type PageProps } from "compose-typescript";
import ProfilePage from "../src/presentation/pages/[username].ts";
import FriendsPage from "../src/presentation/pages/friends.ts";
import SearchPage, { meta } from "../src/presentation/pages/search.ts";
import SettingsPage from "../src/presentation/pages/settings.ts";
import { SearchBox } from "../src/presentation/search/seams.ts";
import { LoadingTexts } from "../src/presentation/shared/loading-texts.ts";
import { LocalMe } from "../src/presentation/shell/locals.ts";
import { LOCALES } from "../src/resources/locales.ts";
import { me, person, renderSignedIn, settle } from "./support.ts";

const props = (params: Record<string, string> = {}): PageProps => ({ params, locale: "id", data: undefined });
const asked: string[] = [];
const nothing = { items: [], nextCursor: null };
const answers: Record<string, unknown> = {
  "/api/search": { people: { items: [person(31)], nextCursor: null }, groups: nothing, posts: nothing },
};

beforeEach(() => void vi.stubGlobal("fetch", async (url: string) => {
  asked.push(url);
  const path = url.split("?")[0];
  if (path === "/api/users/not.there") return new Response("{}", { status: 404 });
  return new Response(JSON.stringify(answers[path] ?? { items: [], nextCursor: null }));
}));
let screen: ReturnType<typeof renderSignedIn> | null = null;
afterEach(() => {
  screen?.dispose();
  screen = null;
  vi.unstubAllGlobals();
});
const text = () => screen!.container.textContent!;

it("connects every page to the backend", async () => {
  screen = renderSignedIn(() => ProfilePage(props({ username: "not.there" })), "/not.there");
  await settle();
  expect(text()).toContain("Profil ini tidak ditemukan");
  screen!.dispose();
  screen = renderSignedIn(() => FriendsPage(props()), "/friends");
  await settle();
  expect(text()).toContain("Tidak ada permintaan baru");
  screen!.dispose();
  screen = renderSignedIn(() => SettingsPage(props()), "/settings");
  expect(text()).toContain("Masuk sebagai me@example.test");
});

it("searches again when the address changes, and the header follows", async () => {
  screen = renderSignedIn(() => { SearchBox(); SearchPage(props()); }, "/search");
  expect(text()).toContain("Apa yang ingin Anda cari?");
  const { router } = screen;
  router.navigate("/search?q=coffee");
  await settle();
  await settle();
  expect(text()).toContain("Person 31");
  const tabs = () => [...screen!.container.querySelectorAll('nav[aria-label="Saring hasil"] a')].map((a) => [a.getAttribute("href"), a.getAttribute("aria-current")]);
  expect(tabs().slice(0, 2)).toEqual([["/search?q=coffee", "page"], ["/search?q=coffee&type=people", "false"]]);
  // The test router has no routes, but its path is still the one of the search page.
  expect(screen.container.querySelector<HTMLInputElement>("[role=combobox]")!.value).toBe("coffee");
  router.navigate("/search?q=tea&type=groups");
  await settle();
  await settle();
  expect(asked.filter((u) => u.startsWith("/api/search"))).toEqual(["/api/search?q=coffee", "/api/search/groups?q=tea"]);
  expect(text()).toContain("Tidak ada hasil untuk “tea”");
  expect(typeof meta === "function" && meta({ ...props(), locale: "en" }).title).toBe("Search | Rukun");
});

it("still has every loaded page of a list after the back button", async () => {
  const pageOf = (from: number, nextCursor: string | null) => ({ items: Array.from({ length: 20 }, (_, i) => person(from + i)), nextCursor });
  vi.stubGlobal("fetch", async (url: string) => {
    asked.push(url);
    const { pathname, searchParams } = new URL(url, location.origin);
    const cursor = searchParams.get("cursor");
    if (pathname === "/api/friends/suggestions") return Response.json(cursor ? pageOf(120, null) : pageOf(100, "next"));
    return pathname.startsWith("/api/users/") ? new Response("{}", { status: 404 }) : Response.json(nothing);
  });
  vi.stubGlobal("scrollTo", vi.fn());
  document.body.innerHTML = '<div id="app"></div>';
  history.replaceState(null, "", "/friends?tab=suggestions");
  asked.length = 0;
  createApp({
    rendering: "app", i18n: { locales: LOCALES },
    pages: { "./pages/friends.ts": { default: FriendsPage }, "./pages/[username].ts": { default: ProfilePage } },
    layout: (page) => CompositionLocalProvider([LocalMe.provides(me)], () => LoadingTexts(page)),
  });
  const shown = () => document.body.textContent!;
  await settle();
  [...document.querySelectorAll("button")].find((b) => b.textContent === "Muat lagi")!.click();
  await settle();
  expect(shown()).toContain("Person 139");

  // happy-dom has no entries to go back to, so the one of the list is kept here.
  let entry: unknown;
  const push = history.pushState.bind(history);
  vi.spyOn(history, "pushState").mockImplementationOnce((...args) => {
    entry = history.state;
    push(...args);
  });
  document.querySelector<HTMLAnchorElement>('a[href="/person.139"]')!.click();
  await settle();
  expect(shown()).not.toContain("Person 139");
  history.replaceState(entry, "", "/friends?tab=suggestions");
  dispatchEvent(new PopStateEvent("popstate"));
  await settle();
  expect(shown()).toContain("Person 139");
  expect(asked.filter((url) => url.startsWith("/api/friends/suggestions"))).toHaveLength(2);
});
