import { flushSync } from "compose-typescript";
import type { EventDetail, EventResponse, EventSummary } from "rukun-contract";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { toNewEvent, validateEventDraft, withResponse, type EventDraft, type EventRepository } from "../src/domain/communities/events/event.ts";
import EventPage from "../src/presentation/pages/events/[id].ts";
import EventsPage from "../src/presentation/pages/events/index.ts";
import { viewerTimeZone } from "../src/presentation/communities/dates.ts";
import { UpcomingEvents } from "../src/presentation/communities/seams.ts";
import { messages } from "../src/presentation/shell/locals.ts";
import { me } from "./support.ts";
import { loadParts, renderSignedIn, settle, summary, type } from "./communities-support.ts";

const { repository } = vi.hoisted(() => ({ repository: {} as Record<string, unknown> }));
vi.mock("../src/di/communities.ts", () => ({ groups: {}, events: repository, listings: {} }));

const inDays = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();
const event = (id: number, { endsAt = inDays(4), overAt = endsAt!, ...more }: Partial<EventDetail> = {}): EventDetail => ({
  id, title: `Event ${id}`, coverUrl: "/e.svg", startsAt: inDays(3), endsAt, overAt, isCancelled: false, place: "Town hall", goingCount: 5, interestedCount: 8,
  myResponse: null, myGuests: 0, description: "", host: summary(2), friendsGoing: [], ...more,
});
const page = (items: EventSummary[]) => ({ items, nextCursor: null });
const use = (fake: Partial<EventRepository>) => {
  for (const name of Object.keys(repository)) delete repository[name];
  Object.assign(repository, fake);
};
const buttonIn = (container: HTMLElement, label: string) => [...container.querySelectorAll("button")].find((b) => b.textContent === label)!;

beforeAll(loadParts);
beforeEach(() => messages.dismiss());

describe("answering an event", () => {
  const open = async (found: EventDetail | null, respond: EventRepository["respond"]) => {
    use({ find: async () => found, respond });
    const screen = renderSignedIn(() => EventPage({ params: { id: "4" }, locale: "id", data: undefined }), "/events/4");
    await settle();
    const click = (label: string) => { buttonIn(screen.container, label).click(); flushSync(); };
    const pressed = () => screen.container.querySelector("[aria-pressed=true]")?.textContent ?? null;
    return { ...screen, click, pressed, text: () => screen.container.textContent! };
  };

  it("moves the counts with the answer", () => {
    const going = withResponse(event(1), "going");
    expect([going.goingCount, going.interestedCount]).toEqual([6, 8]);
    const interested = withResponse(going, "interested");
    expect([interested.goingCount, interested.interestedCount]).toEqual([5, 9]);
    expect(withResponse(interested, null)).toEqual(event(1, { startsAt: interested.startsAt, endsAt: interested.endsAt }));
  });

  it("shows the answer before the server does, then follows the server", async () => {
    let answer!: (e: EventSummary) => void;
    const screen = await open(event(4), () => new Promise((done) => { answer = done; }));
    screen.click("Hadir");
    expect(screen.text()).toContain("6 hadir, 8 tertarik");
    expect(screen.pressed()).toBe("Hadir");
    answer(event(4, { goingCount: 20, myResponse: "going" }));
    await settle();
    expect(screen.text()).toContain("20 hadir, 8 tertarik");
    screen.dispose();
  });

  it("goes back to the old counts on failure", async () => {
    const screen = await open(event(4, { myResponse: "interested" }), async () => { throw new Error("cut off"); });
    screen.click("Hadir");
    expect(screen.text()).toContain("6 hadir, 7 tertarik");
    await settle();
    expect(screen.text()).toContain("5 hadir, 8 tertarik");
    expect(screen.pressed()).toBe("Tertarik");
    expect(messages.visible.value).toBe(true);
    screen.dispose();
  });

  it("sends only the first and the last of quick answers", async () => {
    const sent: EventResponse[] = [];
    const screen = await open(event(4), async (_id, response) => {
      sent.push(response);
      await new Promise((done) => setTimeout(done, 5));
      return withResponse(event(4), response);
    });
    screen.click("Hadir");
    screen.click("Tertarik");
    screen.click("Tertarik");
    await settle(30);
    expect(sent).toEqual(["going", null]);
    expect(screen.pressed()).toBeNull();
    screen.dispose();
  });

  it("shows the time zone and offers to share", async () => {
    const screen = await open(event(4), async () => event(4));
    expect(screen.text()).toContain(`Zona waktu Anda: ${viewerTimeZone(event(4).startsAt, "id")}`);
    expect([buttonIn(screen.container, "Bagikan"), buttonIn(screen.container, "Salin alamat")]).not.toContain(undefined);
    screen.dispose();
  });

  it("lets only the host cancel, after a question", async () => {
    const guest = await open(event(4), async () => event(4));
    expect(buttonIn(guest.container, "Batalkan acara")).toBeUndefined();
    guest.dispose();

    const screen = await open(event(4, { host: me }), async () => event(4));
    const cancel = vi.fn<EventRepository["cancel"]>().mockRejectedValueOnce(new Error("cut off")).mockResolvedValueOnce(event(4, { host: me, isCancelled: true }));
    repository.cancel = cancel;
    const confirm = async () => {
      screen.click("Batalkan acara");
      const question = screen.container.querySelector<HTMLElement>("dialog[role=alertdialog][open]")!;
      expect(question.textContent).toContain("Batalkan Event 4?");
      buttonIn(question, "Batalkan acara").click();
      await settle();
    };
    screen.click("Batalkan acara");
    expect(cancel).not.toHaveBeenCalled();
    screen.click("Tetap adakan");
    await confirm();
    expect(screen.container.querySelector("[aria-pressed]")).not.toBeNull();
    await confirm();
    expect(screen.text()).toContain("Acara ini dibatalkan oleh penyelenggaranya");
    expect([screen.container.querySelector("[aria-pressed]"), buttonIn(screen.container, "Batalkan acara")]).toEqual([null, undefined]);
    screen.dispose();
  });

  it("shows only the start of an event without an end", async () => {
    const startsAt = new Date("2026-03-12T07:00").toISOString();
    const screen = await open(event(4, { startsAt, endsAt: null, overAt: inDays(1) }), async () => event(4));
    expect(screen.text()).toContain("Kamis, 12 Maret 2026 pukul 07.00Zona waktu");
    screen.dispose();
  });

  it("offers no answer once the event is over", async () => {
    const screen = await open(event(4, { startsAt: inDays(-2), endsAt: inDays(-1) }), async () => event(4));
    expect(screen.text()).toContain("Acara ini sudah selesai");
    expect(screen.container.querySelector("[aria-pressed]")).toBeNull();
    screen.dispose();
  });
});

describe("events page", () => {
  it("follows the filter in the address and rolls back on a card", async () => {
    const list = vi.fn(async (filter: string) => page(filter === "past" ? [event(9, { startsAt: inDays(-5) })] : [event(1)]));
    use({ list: list as EventRepository["list"], respond: async () => { throw new Error("cut off"); } });
    const screen = renderSignedIn(() => EventsPage(), "/events");
    await settle();
    buttonIn(screen.container, "Tertarik").click();
    flushSync();
    expect(screen.container.textContent).toContain("5 hadir, 9 tertarik");
    await settle();
    expect(screen.container.textContent).toContain("5 hadir, 8 tertarik");

    screen.container.querySelector<HTMLAnchorElement>("a[href='/events?filter=past']")!.click();
    await settle();
    await settle();
    expect(list.mock.lastCall![0]).toBe("past");
    expect(screen.container.textContent).toContain("Event 9");
    expect(screen.container.querySelector("[aria-pressed]")).toBeNull();
    screen.dispose();
  });
});

describe("calendar of events", () => {
  const starts = (day: number, hour = 9) => new Date(2026, 2, day, hour).toISOString();
  const open = async (url: string) => {
    const between = vi.fn<EventRepository["between"]>(async (from) =>
      (from.getMonth() === 2 ? [event(1, { startsAt: starts(5) }), event(2, { startsAt: starts(5, 19), isCancelled: true }), event(3, { startsAt: starts(20) })] : []));
    const list = vi.fn();
    use({ between, list });
    const screen = renderSignedIn(() => EventsPage(), url);
    await settle();
    await settle();
    const day = (date: string) => screen.container.querySelector<HTMLElement>(`[data-date="${date}"]`)!;
    const titles = () => [...screen.container.querySelectorAll("a[href^='/events/']")].map((a) => a.textContent!.match(/Event \d/)![0]);
    const wait = async () => { await settle(); await settle(); };
    return { ...screen, between, list, day, titles, wait };
  };

  it("marks the days with events and lists those of the month", async () => {
    const { container, between, list, day, titles, dispose } = await open("/events?view=calendar&month=2026-03");
    expect(between.mock.calls[0].slice(0, 2)).toEqual([new Date(2026, 2, 1), new Date(2026, 3, 1)]);
    expect(list).not.toHaveBeenCalled();
    expect(titles()).toEqual(["Event 1", "Event 2", "Event 3"]);
    expect(day("2026-03-05").getAttribute("aria-label")).toBe("Kamis, 5 Maret 2026, 2 acara");
    expect([day("2026-03-05"), day("2026-03-06")].map((d) => d.querySelectorAll("[data-k-day-extra] > *").length)).toEqual([2, 0]);
    expect(container.textContent).toContain("Dibatalkan");
    dispose();
  });

  it("shows one day, and puts it in the address", async () => {
    const { container, day, titles, wait, dispose } = await open("/events?view=calendar&month=2026-03");
    day("2026-03-05").click();
    await wait();
    expect([location.search, titles()]).toEqual(["?view=calendar&month=2026-03&day=2026-03-05", ["Event 1", "Event 2"]]);
    day("2026-03-06").click();
    await wait();
    expect(container.textContent).toContain("Tidak ada acara di hari ini");
    buttonIn(container, "Tampilkan sebulan penuh").click();
    await wait();
    expect([location.search, titles().length]).toEqual(["?view=calendar&month=2026-03", 3]);
    dispose();
  });

  it("follows the arrows and links from month to month, and loads each one once", async () => {
    const { container, router, between, wait, dispose } = await open("/events?view=calendar&month=2026-03&day=2026-03-05");
    container.querySelector<HTMLElement>("button[aria-label='Bulan berikutnya']")!.click();
    await wait();
    expect(location.search).toBe("?view=calendar&month=2026-04");
    expect(container.textContent).toContain("Tidak ada acara di bulan ini");
    router.navigate("/events?view=calendar&month=2026-03");
    await wait();
    expect(container.querySelector("table")!.getAttribute("aria-label")).toBe("Maret 2026");
    expect([location.search, between.mock.calls.length]).toEqual(["?view=calendar&month=2026-03", 2]);
    dispose();
  });
});

describe("new event", () => {
  const now = new Date("2026-03-10T12:00").getTime();
  const draft = (more: Partial<EventDraft> = {}): EventDraft => ({
    title: "Street cleaning", description: "", place: "Park", startsAt: "2026-03-12T07:00", hasEnd: true, endsAt: "2026-03-12T10:00", ...more,
  });
  it("needs a future start and a later end", () => {
    expect(validateEventDraft(draft(), now)).toEqual({});
    expect(validateEventDraft(draft({ title: " ", place: "" }), now)).toEqual({ title: "required", place: "required" });
    expect(validateEventDraft(draft({ startsAt: "2026-03-09T07:00" }), now)).toEqual({ startsAt: "invalid" });
    expect(validateEventDraft(draft({ endsAt: "2026-03-12T06:00" }), now)).toEqual({ endsAt: "invalid" });
    expect(validateEventDraft(draft({ startsAt: null, endsAt: null }), now)).toEqual({ startsAt: "required", endsAt: "required" });
  });
  it("can stay without an end, also when one was filled in before", () => {
    expect(toNewEvent(draft()).endsAt).toBe(new Date("2026-03-12T10:00").toISOString());
    const open = draft({ hasEnd: false, endsAt: "2026-03-01T01:00" });
    expect([validateEventDraft(open, now), toNewEvent(open).endsAt]).toEqual([{}, null]);
  });

  it("takes a date, a time, and only an end when there is one", async () => {
    const create = vi.fn<EventRepository["create"]>(async () => ({ outcome: "ok", value: event(9) }));
    use({ list: async () => page([]), create });
    const { container, dispose } = renderSignedIn(() => EventsPage(), "/events");
    await settle();
    buttonIn(container, "Buat acara").click();
    await settle();
    await settle();
    const group = (label: string) => [...container.querySelectorAll("[role=group]")].find((g) => document.getElementById(g.getAttribute("aria-labelledby") ?? "")?.textContent === label);
    const fill = (label: string, values: string[]) => values.forEach((value, i) => {
      const field = group(label)!.querySelectorAll<HTMLInputElement>("input:not([type=hidden])")[i];
      type(field, value);
      field.dispatchEvent(new Event("blur"));
      flushSync();
    });
    const submit = async () => { container.querySelector("form")!.dispatchEvent(new Event("submit", { cancelable: true })); await settle(); };
    type(container.querySelector("[name=title]")!, "Street cleaning");
    type(container.querySelector("[name=place]")!, "Park");
    fill("Mulai", ["12/03/2099", "07.00"]);
    expect([group("Mulai")!.textContent!.includes(viewerTimeZone("2099-03-12T00:00:00Z", "id")), group("Selesai")]).toEqual([true, undefined]);

    container.querySelector<HTMLInputElement>("form input[type=checkbox]")!.click();
    flushSync();
    // It starts out with a usual length, and a missing half is not taken for "no end".
    expect([...group("Selesai")!.querySelectorAll<HTMLInputElement>("input:not([type=hidden])")].map((i) => i.value)).toEqual(["12/03/2099", "09.00"]);
    fill("Selesai", ["12/03/2099", ""]);
    await submit();
    expect([create.mock.calls.length, group("Selesai")!.textContent!.includes("Isi tanggal dan jam selesai")]).toEqual([0, true]);

    container.querySelector<HTMLInputElement>("form input[type=checkbox]")!.click();
    flushSync();
    await submit();
    expect(create.mock.lastCall![0]).toEqual({ title: "Street cleaning", description: "", place: "Park", startsAt: new Date("2099-03-12T07:00").toISOString(), endsAt: null });
    expect(location.pathname).toBe("/events/9");
    dispose();
  });
});

it("shows the next events on the home page, and nothing without any", async () => {
  use({ list: async () => page([event(1), event(2), event(3)]) });
  const shown = renderSignedIn(() => UpcomingEvents());
  await settle();
  expect(shown.container.querySelectorAll("li").length).toBe(2);
  shown.dispose();
  use({ list: async () => page([]) });
  const hidden = renderSignedIn(() => UpcomingEvents());
  await settle();
  expect(hidden.container.textContent).toBe("");
  hidden.dispose();
});
