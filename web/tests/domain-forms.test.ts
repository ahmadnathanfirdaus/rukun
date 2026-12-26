import { FormState, flushSync, type FormScope } from "compose-typescript";
import { describe, expect, it, vi } from "vitest";
import { toCalendarFile } from "../src/domain/communities/events/calendar-file.ts";
import { withResponse } from "../src/domain/communities/events/event.ts";
import { DEFAULT_ALERT_SETTINGS, isQuietAt, topicOf } from "../src/domain/notifications/alert-settings.ts";
import { byYear } from "../src/domain/people/albums.ts";
import { INTERESTS } from "../src/domain/people/interests.ts";
import { DEFAULT_SETTINGS, parseDeviceSettings } from "../src/domain/settings/device-settings.ts";
import { errorsFrom, rulesFrom } from "../src/presentation/shared/domain-rules.ts";
import { FormSteps } from "../src/presentation/shared/form-steps.ts";
import { renderSignedIn, settle } from "./support.ts";

const scope: FormScope = { launch: (block) => { void block(new AbortController().signal); return { cancel() {} }; } };

describe("forms with the rules of the domain", () => {
  const check = ({ from, to }: { from: number; to: number }) => ({ ...(from < 0 && { from: "invalid" as const }), ...(to < from && { to: "too_short" as const }) });
  const say = (field: string, code: string) => `${field} ${code}`;

  it("say what the domain says, also about two fields together", async () => {
    const form = new FormState({ scope, initial: { from: 5, to: 3 }, rules: rulesFrom<{ from: number; to: number }>(["from", "to"], check, say as never), onSubmit: () => {} });
    expect(await form.submit()).toBe(false);
    expect(form.errors).toEqual({ to: "to too_short" });
    // The rule belongs to the other field, and still follows this one.
    form.set("from", 2);
    expect(form.errors).toEqual({});
  });
  it("put the answer of the server at its fields", () => {
    const errors = errorsFrom({ name: "taken" }, say as never);
    expect((errors.name as () => string)()).toBe("name taken");
  });

  it("go on step by step, and come back to the step the server complains about", async () => {
    const save = vi.fn(async () => ({ errors: { email: "Taken" } }));
    const form = new FormState({ scope, initial: { name: "", email: "" }, rules: { name: ({ length }: string) => !length && "Missing" }, onSubmit: save });
    const { container, dispose } = renderSignedIn(() => FormSteps({
      label: "Steps", form, submitLabel: "Send", submittingLabel: "Sending",
      steps: ["name", "email", "rest"].map((id) => ({ id, label: id, fields: id === "rest" ? [] : [id], content: () => {} })),
    }));
    const press = async (label: string) => { [...container.querySelectorAll("button")].find((b) => b.textContent === label)!.click(); await settle(); };
    const current = () => container.querySelector("[aria-current=step]")!.textContent;
    await press("Continue");
    expect(current()).toContain("name");
    form.set("name", "Ani");
    flushSync();
    await press("Continue");
    await press("Continue");
    expect(current()).toContain("rest");
    await form.submit();
    await settle();
    expect(current()).toContain("email");
    dispose();
  });
});

it("counts guests as people who are going", () => {
  const event = { goingCount: 5, interestedCount: 2, myResponse: "interested", myGuests: 0 } as never;
  const going = withResponse(event, "going", 2);
  expect(going).toMatchObject({ goingCount: 8, interestedCount: 1, myGuests: 2 });
  expect(withResponse(going, "going", 0)).toMatchObject({ goingCount: 6, myGuests: 0 });
  expect(withResponse(going, null, 4)).toMatchObject({ goingCount: 5, myGuests: 0, myResponse: null });
});

it("writes events as a calendar file that other apps can read", () => {
  const file = toCalendarFile({
    id: 4, title: "Clean-up; together, all", place: "Hall \\ RW", startsAt: "2026-12-27T01:00:00.000Z", endsAt: null, description: `One\nTwo ${"é".repeat(60)}`,
  }, "https://rukun.example/events/4", new Date("2026-12-26T00:00:00Z"));
  const lines = file.split("\r\n");
  expect(lines).toContain("DTSTART:20261227T010000Z");
  expect(lines).toContain("SUMMARY:Clean-up\\; together\\, all");
  expect(lines).toContain("LOCATION:Hall \\\\ RW");
  expect(file.includes("DTEND")).toBe(false);
  expect(Math.max(...lines.map((line) => new TextEncoder().encode(line).length))).toBeLessThanOrEqual(75);
  expect(file.replaceAll("\r\n ", "")).toContain(`DESCRIPTION:One\\nTwo ${"é".repeat(60)}`);
});

it("puts months into years, the newest first", () => {
  expect(byYear([{ month: "2026-12", count: 3 }, { month: "2026-02", count: 1 }, { month: "2025-07", count: 5 }])).toEqual([
    { year: "2026", count: 4, months: [{ month: "2026-12", count: 3 }, { month: "2026-02", count: 1 }] }, { year: "2025", count: 5, months: [{ month: "2025-07", count: 5 }] },
  ]);
});

describe("settings of this device", () => {
  it("survive whatever was stored", () => {
    expect([parseDeviceSettings(null), parseDeviceSettings({ textPercent: 900, hasShortcuts: "no", language: "xx" })]).toEqual([DEFAULT_SETTINGS, { textPercent: 160, hasShortcuts: true, language: null }]);
    expect(parseDeviceSettings({ language: "id" }).language).toBe("id");
  });
  it("know when it is quiet, also through midnight", () => {
    const night = { from: "22:00", to: "06:00" };
    expect(["21:59", "22:00", "03:00", "06:00"].map((clock) => isQuietAt(night, clock))).toEqual([false, true, true, false]);
    expect([isQuietAt({ from: "12:00", to: "13:00" }, "12:30"), isQuietAt(null, "03:00"), isQuietAt({ from: "08:00", to: "08:00" }, "08:00")]).toEqual([true, false, false]);
  });
  it("sort news by topic", () => {
    expect((["friend_request", "offer_received", "event_cancelled", "comment"] as const).map((kind) => topicOf(kind as never))).toEqual(["friends", "sales", "communities", "posts"]);
    expect(DEFAULT_ALERT_SETTINGS.mutedTopics).toEqual([]);
  });
});

it("knows every interest once", () => {
  expect(new Set(INTERESTS).size).toBe(INTERESTS.length);
});
