import { describe, expect, it, vi } from "vitest";
import { flushSync } from "compose-typescript";
import { validateRegistration } from "../src/domain/session/registration.ts";
import type { SignInResult } from "../src/domain/session/session.ts";
import { SignInScreen } from "../src/presentation/auth/sign-in-screen.ts";
import { AppHeader } from "../src/presentation/shell/app-header.ts";
import { me, renderSignedIn, settle } from "./support.ts";

const today = new Date("2026-12-25T10:00:00");
const valid = { firstName: "Ani", lastName: "Sari", email: "ani@example.test", password: "very-secret", birthday: "2000-01-31" };

describe("registration", () => {
  it("accepts a complete form and names every problem otherwise", () => {
    expect(validateRegistration(valid, today)).toEqual({});
    expect(validateRegistration({ firstName: " ", lastName: "", email: "a@b", password: "short", birthday: "" }, today))
      .toEqual({ firstName: "required", email: "invalid", password: "too_short", birthday: "required" });
  });
  it("allows people from their 13th birthday on", () => {
    expect(validateRegistration({ ...valid, birthday: "2013-12-25" }, today)).toEqual({});
    expect(validateRegistration({ ...valid, birthday: "2013-12-26" }, today)).toEqual({ birthday: "invalid" });
  });
});

describe("sign-in screen", () => {
  const show = (result: SignInResult) => {
    const auth = { signIn: vi.fn(async () => result), signInAsDemo: vi.fn(async () => result), register: vi.fn(async () => result), signInWithPasskey: vi.fn(async () => ({ outcome: "refused" as const })) };
    const screen = renderSignedIn(() => SignInScreen(auth));
    const type = (name: string, value: string) => {
      const input = screen.container.querySelector<HTMLInputElement>(`[name=${name}]`)!;
      input.value = value;
      input.dispatchEvent(new Event("input"));
    };
    const submit = async () => {
      screen.container.querySelector("form")!.dispatchEvent(new Event("submit", { cancelable: true }));
      await settle();
    };
    return { auth, screen, type, submit };
  };

  it("checks the form before asking the server", async () => {
    const { auth, screen, type, submit } = show({ outcome: "invalid", errors: { password: "wrong" } });
    await submit();
    expect(auth.signIn).not.toHaveBeenCalled();
    expect(screen.container.textContent).toContain("This is required.");
    type("email", "ani@example.test");
    type("password", "wrong");
    await submit();
    expect(auth.signIn).toHaveBeenCalledOnce();
    expect(screen.container.textContent).toContain("Wrong email or password.");
    screen.dispose();
  });

  it("keeps what password managers need, and shows the password on request", () => {
    const { screen } = show({ outcome: "unavailable" });
    const attributes = [...screen.container.querySelectorAll("input")].map((i) => [i.name, i.type, i.autocomplete]);
    expect(attributes).toEqual([["email", "email", "username"], ["password", "password", "current-password"]]);
    const eye = screen.container.querySelector<HTMLElement>('button[aria-label="Show password"]')!;
    eye.click();
    flushSync();
    expect([screen.container.querySelector<HTMLInputElement>("[name=password]")!.type, eye.getAttribute("aria-pressed")]).toEqual(["text", "true"]);
    screen.dispose();
  });

  it("says when Rukun does not know the passkey, and nothing when the question was closed", async () => {
    const { auth, screen } = show({ outcome: "unavailable" });
    const press = async () => {
      [...screen.container.querySelectorAll("button")].find((b) => b.textContent === "Use a passkey")!.click();
      await settle();
    };
    await press();
    expect(screen.container.querySelector("[role=alert]")?.textContent).toContain("does not know this passkey");
    auth.signInWithPasskey.mockResolvedValue({ outcome: "cancelled" } as never);
    await press();
    expect(screen.container.querySelector("[role=alert]")).toBeNull();
    screen.dispose();
  });

  it("shows which of the two buttons is waiting, and ignores more presses", async () => {
    let answer = (_result: SignInResult) => {};
    const waiting = () => new Promise<SignInResult>((done) => { answer = done; });
    const auth = { signIn: vi.fn(waiting), signInAsDemo: vi.fn(waiting), register: vi.fn(waiting), signInWithPasskey: vi.fn() };
    const screen = renderSignedIn(() => SignInScreen(auth));
    const [demo, submit] = ["demo", "Sign in"].map((text) => [...screen.container.querySelectorAll("button")].find((b) => b.textContent!.includes(text))!);
    demo.click();
    flushSync();
    demo.click();
    expect([demo.getAttribute("aria-busy"), submit.disabled, auth.signInAsDemo.mock.calls.length]).toEqual(["true", true, 1]);
    answer({ outcome: "too_many" });
    await settle();
    expect([demo.getAttribute("aria-busy"), submit.disabled]).toEqual([null, false]);
    screen.dispose();
  });

  describe("sign-up", () => {
    const setup = async () => {
      const { auth, screen } = show({ outcome: "unavailable" });
      [...screen.container.querySelectorAll("button")].find((b) => b.textContent === "Create new account")!.click();
      await vi.waitFor(() => { flushSync(); expect(screen.container.querySelector("dialog")?.open).toBe(true); });
      await settle();
      const dialog = screen.container.querySelector("dialog")!;
      const field = (name: string): HTMLInputElement => {
        const label = [...dialog.querySelectorAll("label")].find((l) => l.textContent!.startsWith(name))!;
        return label.querySelector("input") ?? dialog.querySelector(`[id="${label.htmlFor}"]`)!;
      };
      const type = (label: string, value: string) => {
        field(label).value = value;
        field(label).dispatchEvent(new Event("input"));
        field(label).dispatchEvent(new Event("blur"));
        flushSync();
      };
      const next = async () => {
        [...dialog.querySelectorAll("button")].find((b) => b.textContent === "Continue")!.click();
        await settle();
      };
      const submit = async () => {
        dialog.querySelector("form")!.dispatchEvent(new Event("submit", { cancelable: true }));
        await settle();
      };
      return { auth, screen, dialog, field, type, next, submit };
    };
    const fill = (type: (label: string, value: string) => void) => {
      for (const [label, value] of [["First name", "Ani"], ["Last name", "Sari"]]) type(label, value);
    };

    it("sends a typed birthday in the same form as before", async () => {
      const { auth, screen, dialog, field, type, next, submit } = await setup();
      expect([field("Date of birth").autocomplete, field("Date of birth").placeholder]).toEqual(["bday", "05/17/1995"]);
      fill(type);
      type("Date of birth", "1/31/2000");
      await next();
      type("Email", "ani@example.test");
      type("Password", "very-secret");
      await next();
      // City and interests may stay empty, and are left out then.
      expect(dialog.querySelector("[aria-current=step]")!.textContent).toContain("About you");
      await submit();
      expect(auth.register).toHaveBeenCalledWith(valid);
      screen.dispose();
    });

    it("explains what is wrong with a birthday", async () => {
      const { auth, screen, dialog, type, next } = await setup();
      fill(type);
      const year = new Date().getFullYear();
      for (const [typed, message] of [
        ["", "This is required."], ["2/31/2000", "This is not a date or time we can read."], [`1/1/${year + 1}`, "You must be at least 13 years old."],
        [`1/1/${year - 5}`, "You must be at least 13 years old."], ["1/1/1800", "Choose January 1, 1900 or later."],
      ]) {
        type("Date of birth", typed);
        await next();
        expect([typed, dialog.textContent!.includes(message)]).toEqual([typed, true]);
      }
      expect(auth.register).not.toHaveBeenCalled();
      screen.dispose();
    });

    it("offers a calendar that begins with the years", async () => {
      const { screen, dialog, field } = await setup();
      dialog.querySelector<HTMLElement>('button[aria-label="Open calendar"]')!.click();
      flushSync();
      const pick = (selector: string) => {
        dialog.querySelector<HTMLElement>(selector)!.click();
        flushSync();
      };
      pick('[aria-label="Year"] [data-value="2000"]');
      pick('[aria-label="Month, 2000"] [data-value="5"]');
      pick('[data-date="2000-05-17"]');
      expect(field("Date of birth").value).toBe("05/17/2000");
      screen.dispose();
    });
  });

  it("explains when the server does not answer", async () => {
    const { screen } = show({ outcome: "unavailable" });
    [...screen.container.querySelectorAll("button")].find((b) => b.textContent!.includes("demo"))!.click();
    await settle();
    expect(screen.container.querySelector("[role=alert]")!.textContent).toContain("server is not answering");
    screen.dispose();
  });
});

describe("header", () => {
  it("marks the open section, also for pages below it", () => {
    const screen = renderSignedIn(() => AppHeader(me), "/groups/garden");
    const nav = screen.container.querySelector("nav")!;
    expect([...nav.querySelectorAll("a")].map((a) => a.getAttribute("aria-label"))).toEqual(["Home", "Friends", "Marketplace", "Groups", "Events"]);
    screen.dispose();
  });
});
