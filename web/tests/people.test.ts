import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { flushSync, rememberQuery } from "compose-typescript";
import { createUploadManager } from "compose-typescript/files";
import { createHttpClient } from "compose-typescript/network";
import { createFakeMediaDevices } from "compose-typescript/device/testing";
import { createFakePermissions, restoreBrowser } from "compose-typescript/permissions/testing";
import type { FriendRequest, MediaItem, Page, Post, Profile } from "rukun-contract";
import { createPeopleApiRepository } from "../src/data/people/people-api-repository.ts";
import { deviceSettings } from "../src/di/device.ts";
import { relationships } from "../src/di/people.ts";
import type { MediaUploads } from "../src/di/uploads.ts";
import type { PasskeyProblem, PasskeyRepository } from "../src/domain/people/passkeys.ts";
import type { PeopleRepository } from "../src/domain/people/people.ts";
import { unreadCounts } from "../src/di/notifications.ts";
import { profileChanges, toProfileForm, validateProfile } from "../src/domain/people/profile-form.ts";
import { validatePasswordForm } from "../src/domain/people/account.ts";
import { ChangePasswordViewModel } from "../src/presentation/people/change-password-view-model.ts";
import { EditProfileViewModel, type EditProfileDependencies } from "../src/presentation/people/edit-profile-view-model.ts";
import { FriendsScreen } from "../src/presentation/people/friends-screen.ts";
import { FriendsViewModel, toFriendSection } from "../src/presentation/people/friends-view-model.ts";
import { EditProfileDialog, PhotoAlbums, ProfileFeed, SearchablePeople } from "../src/presentation/people/parts.ts";
import { CameraStep, CropStep } from "../src/presentation/people/pictures/picture-steps.ts";
import { PasskeySettings } from "../src/presentation/people/passkey-settings.ts";
import { PasskeysViewModel } from "../src/presentation/people/passkeys-view-model.ts";
import { ProfileScreen } from "../src/presentation/people/profile-screen.ts";
import { ProfileViewModel, toProfileTab, type ProfileDependencies } from "../src/presentation/people/profile-view-model.ts";
import { learningPeople } from "../src/presentation/people/relationship-store.ts";
import { SettingsScreen } from "../src/presentation/people/settings-screen.ts";
import { person, post, renderSignedIn, settle } from "./support.ts";

const profile = (more: Partial<Profile> = {}): Profile => ({
  ...person(2), coverUrl: "/c/2.svg", bio: "Likes coffee", work: "Teacher", education: null, city: "Bandung", hometown: null, birthday: "1990-05-17",
  joinedAt: "2024-02-01T00:00:00.000Z", friendCount: 12, interests: ["coffee"], ...more,
});
const page = <T>(...items: T[]): Page<T> => ({ items, nextCursor: null });

const request = (id: number): FriendRequest => ({ person: person(id, { relationship: "request_received" }), sentAt: new Date().toISOString() });

const fakePasskeys = (more: Partial<PasskeyRepository> = {}): PasskeyRepository => ({ list: async () => [], add: async () => null, remove: async () => {}, ...more });
const fakePeople = (more: Partial<PeopleRepository> = {}): PeopleRepository => ({
  profile: async () => profile(),
  friendsOf: async (_name, { query }) => page(...[person(5), person(6)].filter((p) => p.name.includes(query ?? ""))),
  photosOf: async () => page({ id: 1, postId: 40, url: "/p/1.svg", alt: "Rice fields in the morning", createdAt: "2026-11-05T08:00:00.000Z" }),
  postsOf: async () => page(),
  updateProfile: async (change) => ({ outcome: "ok", profile: profile({ relationship: "self", ...change } as Partial<Profile>) }),
  friends: async () => page(person(5, { relationship: "friends" })),
  suggestions: async () => page(person(7)),
  requests: async () => page(request(8)),
  photoMonthsOf: async () => [{ month: "2026-11", count: 1 }],
  friendCode: async () => "7K3M9QXA",
  renewFriendCode: async () => "A2B3C4D5",
  findByCode: async () => ({ outcome: "unknown" }),
  connect: async () => "friends", // unused: see the stubbed fetch below
  disconnect: async () => "none",
  ...more,
});

type Send = (file: File) => Promise<MediaItem>;
const uploaded = (url: string): MediaItem => ({ id: 1, kind: "image", url, width: 720, height: 720, alt: "" });
/** The real queue, with answers from the test instead of a server. */
const fakeUploads = (send: Send = async (file) => uploaded(`/media/uploads/${file.name}`)) => (): MediaUploads => {
  const manager = createUploadManager<MediaItem>({ upload: send, retries: 0, records: null });
  return { manager, add: (file) => manager.add(file) };
};
/** Cutting needs a canvas, which the test browser does not have. */
const keepPhoto: EditProfileDependencies["makePicture"] = async (_kind, photo) => photo;

/** The form with fake uploads, and without waiting for its download. */
const loadEditor = (people: PeopleRepository): ProfileDependencies["loadEditor"] => async () => (own, onSaved) =>
  new EditProfileViewModel(own, { people, createUploads: fakeUploads(), makePicture: keepPhoto }, onSaved);
beforeAll(() => Promise.all([EditProfileDialog, PhotoAlbums, ProfileFeed, SearchablePeople, CameraStep, CropStep].map((part) => part.preload())));

let screen: ReturnType<typeof renderSignedIn> | null = null;
// FriendButton talks to the store of the whole app, so its requests are answered here.
beforeEach(() => void vi.stubGlobal("fetch", async (_url: string, { method }: RequestInit) =>
  new Response(JSON.stringify({ relationship: method === "PUT" ? "friends" : "none" }))));
afterEach(() => {
  screen?.dispose();
  screen = null;
  vi.unstubAllGlobals();
  restoreBrowser();
});
const text = () => screen!.container.textContent!;
const find = (label: string) => [...screen!.container.querySelectorAll<HTMLElement>("a, button")].find((e) => e.textContent === label)!;
const press = async (label: string) => {
  find(label).click();
  await settle();
};

describe("profile page", () => {
  const open = async (people = fakePeople(), url = "/person.2") => {
    const onMeChanged = vi.fn();
    const vm = new ProfileViewModel("person.2", { people: learningPeople(people, relationships), relationships, onMeChanged, loadEditor: loadEditor(people) });
    screen = renderSignedIn(() => ProfileScreen(vm, toProfileTab(rememberQuery("tab"))), url);
    await settle();
    return { vm, onMeChanged };
  };

  it("shows the person and moves between tabs in the address", async () => {
    await open();
    expect(screen!.container.querySelector("h1")!.textContent).toBe("Person 2");
    expect(text()).toContain("Lives in Bandung");
    expect(find("Posts").getAttribute("aria-current")).toBe("page");

    await press("About");
    expect(location.search).toBe("?tab=about");
    expect(find("About").getAttribute("aria-current")).toBe("page");
    expect(find("Posts").getAttribute("aria-current")).toBe("false");
    expect(text()).toContain("May 17, 1990");
    expect(text()).not.toContain("Not filled in yet");

    await press("Photos");
    await PhotoAlbums.preload();
    await settle();
    await settle();
    const photo = screen!.container.querySelector<HTMLElement>('a[href="/posts/40"]')!;
    expect(photo.getAttribute("aria-label")).toBe("Rice fields in the morning");
  });

  it("opens the tab from the address and searches friends", async () => {
    await open(fakePeople(), "/person.2?tab=friends");
    expect(text()).toContain("Person 6");
    const input = screen!.container.querySelector<HTMLInputElement>('input[type="search"]')!;
    input.value = "Person 5";
    input.dispatchEvent(new Event("input"));
    await settle(300);
    expect(text()).toContain("Person 5");
    expect(text()).not.toContain("Person 6");
    input.value = "zzz";
    input.dispatchEvent(new Event("input"));
    await settle(300);
    expect(text()).toContain("Nobody matches “zzz”");
  });

  it("counts a friendship that starts on this screen", async () => {
    await open(fakePeople({ profile: async () => profile({ relationship: "request_received" }) }));
    expect(text()).toContain("12 friends");
    await press("Accept");
    expect(text()).toContain("13 friends");
    expect(find("Edit profile")).toBeUndefined();
  });

  it("is friendly about unknown usernames, and can retry after a failure", async () => {
    await open(fakePeople({ profile: async () => null }));
    expect(text()).toContain("We could not find this profile");
    screen!.dispose();

    let online = false;
    await open(fakePeople({ profile: async () => { if (!online) throw new Error("cut off"); return profile(); } }));
    online = true;
    await press("Try again");
    expect(text()).toContain("Person 2");
  });

  it("pulls in a new profile, posts, and lists, and keeps the old ones until then", async () => {
    let answers = { name: "Person 2", posts: page<Post>(), friends: [person(5)] };
    let arrive = () => {};
    const people = fakePeople({
      profile: () => new Promise((done) => { arrive = () => done(profile({ name: answers.name })); }),
      postsOf: vi.fn(async () => answers.posts), friendsOf: async () => page(...answers.friends),
    });
    const { vm } = await open(people);
    arrive();
    await settle();
    answers = { name: "New Name", posts: page(post(9)), friends: [person(6)] };
    screen!.container.querySelector<HTMLElement>("[data-k-pull-button] button")!.click();
    await settle();
    expect([vm.isRefreshing.value, text().includes("New Name"), text().includes("Person 5")]).toEqual([true, false, true]);
    arrive();
    await settle();
    await settle();
    expect([vm.isRefreshing.value, text().includes("New Name"), text().includes("Post 9"), text().includes("Person 6")]).toEqual([false, true, true, true]);
    // Once for the first feed and once for the refresh: the new feed takes over what the refresh brought.
    expect(people.postsOf).toHaveBeenCalledTimes(2);
  });

  it("stays as it was when a refresh fails, and says so", async () => {
    let online = true;
    const { vm } = await open(fakePeople({ profile: async () => { if (!online) throw new Error("cut off"); return profile(); } }));
    online = false;
    expect(await vm.refresh("posts")).toBe(false);
    flushSync();
    expect([text().includes("Lives in Bandung"), vm.isRefreshing.value]).toEqual([true, false]);
    vm.clear();
  });

  it("is there at once after the back button, and only looks up the person again", async () => {
    let name = "Person 2";
    const friendsOf = vi.fn(fakePeople().friendsOf);
    const { vm } = await open(fakePeople({ profile: async () => profile({ name }), friendsOf }));
    screen!.dispose();
    name = "Changed Elsewhere";
    screen = renderSignedIn(() => ProfileScreen(vm, "about"), "/person.2?tab=about");
    expect(screen.container.querySelector("h1")!.textContent).toBe("Person 2");
    await settle();
    expect(screen.container.querySelector("h1")!.textContent).toBe("Changed Elsewhere");
    expect(friendsOf).toHaveBeenCalledOnce();
  });

  it("tells when the form could not be downloaded, and tries again on the next press", async () => {
    let online = false;
    const vm = new ProfileViewModel("person.2", {
      people: fakePeople({ profile: async () => profile({ relationship: "self" }) }), relationships, onMeChanged: vi.fn(),
      loadEditor: async () => { if (!online) throw new Error("cut off"); return loadEditor(fakePeople())(); },
    });
    expect([await vm.startEditing(profile()), vm.editor.value, vm.isOpeningEditor.value]).toEqual([false, null, false]);
    online = true;
    expect([await vm.startEditing(profile()), vm.editor.value !== null]).toEqual([true, true]);
    vm.clear();
  });

  it("edits the own profile and passes the new name on to the header", async () => {
    const { onMeChanged } = await open(fakePeople({ profile: async () => profile({ relationship: "self" }) }));
    await press("Edit profile");
    const dialog = screen!.container.querySelector<HTMLDialogElement>('dialog[aria-label="Edit profile"]')!;
    expect(dialog.open).toBe(true);
    const name = screen!.container.querySelector<HTMLInputElement>("dialog input[name=name]")!;
    name.value = " ";
    name.dispatchEvent(new Event("input"));
    const submit = async () => {
      dialog.querySelector("form")!.dispatchEvent(new Event("submit", { cancelable: true }));
      await settle();
    };
    await submit();
    expect([name.getAttribute("aria-invalid"), document.activeElement]).toEqual(["true", name]);
    name.value = "New Name";
    name.dispatchEvent(new Event("input"));
    await submit();
    expect(dialog.open).toBe(false);
    expect(screen!.container.querySelector("h1")!.textContent).toBe("New Name");
    expect(onMeChanged).toHaveBeenCalledWith({ name: "New Name", avatarUrl: "/a/2.svg", coverUrl: "/c/2.svg" });
  });
});

describe("edit dialog", () => {
  /** The start of a real picture, because its content is looked at before anything else. */
  const PNG = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="), (c) => c.charCodeAt(0));
  const open = async () => {
    const people = fakePeople({ profile: async () => profile({ relationship: "self" }) });
    const vm = new ProfileViewModel("person.2", { people: learningPeople(people, relationships), relationships, onMeChanged: vi.fn(), loadEditor: loadEditor(people) });
    screen = renderSignedIn(() => ProfileScreen(vm, "about"), "/person.2?tab=about");
    await settle();
    await press("Edit profile");
    return vm;
  };
  const pressIcon = async (label: string) => {
    screen!.container.querySelector<HTMLElement>(`dialog button[aria-label="${label}"]`)!.click();
    await settle();
  };
  const shown = () => [...screen!.container.querySelectorAll("dialog")].filter((d) => d.open);
  const pick = async (label: string, file: File) => {
    screen!.container.querySelector<HTMLElement>(`button[aria-label="${label}"]`)!.click();
    const input = document.querySelector<HTMLInputElement>("body > input[type=file]")!;
    Object.defineProperty(input, "files", { value: [file] });
    input.dispatchEvent(new Event("change"));
    await settle(20);
  };

  it("asks before throwing away changes, and only then", async () => {
    const vm = await open();
    await pressIcon("Close");
    expect(vm.editor.value).toBeNull();

    await press("Edit profile");
    vm.editor.value!.form.set("bio", "Something new");
    flushSync();
    await pressIcon("Close");
    expect(shown()).toHaveLength(2);
    await press("Keep editing");
    expect([shown().length, vm.editor.value!.form.values.bio]).toEqual([1, "Something new"]);
    await pressIcon("Close");
    await press("Discard");
    expect([shown().length, vm.editor.value]).toEqual([0, null]);
  });

  it("asks once before leaving the page with changes, by link or by closing the tab", async () => {
    const vm = await open();
    const closeTab = () => {
      const event = new Event("beforeunload", { cancelable: true });
      dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(closeTab()).toBe(false);
    vm.editor.value!.form.set("bio", "Something new");
    flushSync();
    expect(closeTab()).toBe(true);

    const leave = async () => {
      screen!.router.navigate("/friends");
      await settle();
    };
    await leave();
    expect([location.pathname, shown().length]).toEqual(["/person.2", 2]);
    await press("Keep editing");
    expect([location.pathname, shown().length, vm.editor.value!.form.values.bio]).toEqual(["/person.2", 1, "Something new"]);
    await leave();
    await press("Discard");
    expect([location.pathname, shown().length]).toEqual(["/friends", 1]);
    // The page goes away, and with it the form, although its lists stay for the back button.
    screen!.dispose();
    expect([vm.editor.value, closeTab()]).toEqual([null, false]);
    screen = null;
  });

  it("opens a chosen photo in the cropper, and refuses other files", async () => {
    const vm = await open();
    await pick("Choose: Profile picture", new File(["not a picture"], "notes.txt", { type: "text/plain" }));
    expect([shown().length, text().includes("This picture cannot be used.")]).toEqual([1, true]);
    await pick("Choose: Profile picture", new File([PNG], "me.png", { type: "image/png" }));
    expect(shown()).toHaveLength(2);
    const area = screen!.container.querySelector('[aria-label="Part of the photo that is used"]')!;
    const img = area.querySelector("img")!;
    Object.defineProperties(img, { naturalWidth: { value: 800 }, naturalHeight: { value: 600 } });
    img.dispatchEvent(new Event("load"));
    flushSync();
    await press("Use this photo");
    await settle();
    expect(shown()).toHaveLength(1);
    expect(vm.editor.value!.pictures.value.avatar!.upload!.result!.url).toBe("/media/uploads/me.png");
    expect(text()).toContain("Ready. Save your profile to use it.");
  });

  it("takes a photo after explaining the camera, and turns it off again", async () => {
    const media = createFakeMediaDevices({ permissions: createFakePermissions({ camera: "prompt" }) });
    await open();
    await pressIcon("Take photo: Profile picture");
    expect([media.running, text().includes("The browser will ask")]).toEqual([[], true]);
    await press("Allow the camera");
    await settle();
    expect(media.running).toEqual(["video:Front camera"]);
    const shutter = [...shown()[1].querySelectorAll("button")].find((b) => b.textContent === "Take photo")!;
    shutter.click();
    await settle();
    expect(screen!.container.querySelector('[aria-label="Part of the photo that is used"]')).toBeTruthy();
    expect(media.running).toEqual([]);
  });

  it("offers a file when there is no camera, or it is blocked", async () => {
    createFakeMediaDevices({ permissions: createFakePermissions({ camera: "denied" }) });
    await open();
    await pressIcon("Take photo: Cover photo");
    expect(shown()[1].textContent).toContain("The camera is blocked for Rukun.");
    expect([...shown()[1].querySelectorAll("button")].some((b) => b.textContent === "Choose")).toBe(true);
    screen!.dispose();

    restoreBrowser();
    createFakeMediaDevices({ permissions: createFakePermissions(), cameras: [] });
    await open();
    await pressIcon("Take photo: Cover photo");
    await press("Allow the camera");
    expect(shown()[1].textContent).toContain("There is no camera on this device.");
  });
});

describe("profile form", () => {
  it("validates and sends only what changed", () => {
    const own = profile();
    const form = { ...toProfileForm(own), name: "  ", work: "x".repeat(101) };
    expect(validateProfile(form)).toEqual({ name: "required", work: "too_long" });
    expect(validateProfile(toProfileForm(own))).toEqual({});
    expect(profileChanges({ ...toProfileForm(own), work: " ", hometown: " Garut ", bio: "" }, own)).toEqual({ work: null, hometown: "Garut", bio: "" });
    expect(profileChanges(toProfileForm(own), own)).toEqual({});
  });

  const editor = (more: Partial<EditProfileDependencies> = {}) => {
    const onSaved = vi.fn();
    return { onSaved, vm: new EditProfileViewModel(profile(), { people: fakePeople(), createUploads: fakeUploads(), makePicture: keepPhoto, ...more }, onSaved) };
  };
  const picture = (name: string) => new File(["x"], name, { type: "image/png" });

  it("waits for uploads and keeps only the last chosen picture", async () => {
    const answers: Record<string, () => void> = {};
    const updateProfile = vi.fn(fakePeople().updateProfile);
    const { vm, onSaved } = editor({
      people: { updateProfile }, createUploads: fakeUploads((file) => new Promise((done) => { answers[file.name] = () => done(uploaded(`/${file.name}`)); })),
    });
    vm.choosePicture("avatar", picture("a.png"), null);
    await settle();
    vm.choosePicture("avatar", picture("b.png"), null);
    await settle();
    void vm.form.submit();
    await settle();
    expect([vm.form.error, updateProfile.mock.calls.length]).toEqual([expect.stringContaining("not uploaded yet"), 0]);
    answers["b.png"]();
    answers["a.png"]();
    await settle();
    void vm.form.submit();
    await settle();
    expect(updateProfile).toHaveBeenCalledWith({ avatarUrl: "/b.png" });
    expect(onSaved).toHaveBeenCalledOnce();
  });

  it("knows when something would be lost", async () => {
    const { vm } = editor();
    expect(vm.hasChanges).toBe(false);
    vm.form.set("city", "Garut");
    expect(vm.hasChanges).toBe(true);
    vm.form.set("city", "Bandung");
    vm.choosePicture("cover", picture("c.png"), null);
    expect(vm.hasChanges).toBe(true);
    await settle();
    vm.removePicture("cover");
    expect([vm.hasChanges, vm.pictures.value]).toEqual([false, {}]);
  });

  it("shows errors of the server and clears them while editing", async () => {
    const { vm, onSaved } = editor({ people: { updateProfile: async () => ({ outcome: "invalid", errors: { bio: "too_long" } }) } });
    vm.form.set("bio", "New");
    void vm.form.submit();
    await settle();
    expect([vm.form.errors, vm.form.isSubmitting]).toEqual([{ bio: "Too long." }, false]);
    vm.form.set("bio", "Short");
    expect(vm.form.errors).toEqual({});
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("keeps what was typed when a picture or the connection fails, and sends the picture again", async () => {
    let online = false;
    const { vm, onSaved } = editor({
      createUploads: fakeUploads(async () => { if (!online) throw new Error("cut off"); return uploaded("/c.png"); }),
      people: { updateProfile: async () => { throw new Error("cut off"); } },
    });
    vm.form.set("name", "Other Name");
    vm.choosePicture("cover", picture("c.png"), null);
    await settle();
    const { upload } = vm.pictures.value.cover!;
    expect([upload!.status, vm.form.values.name]).toEqual(["failed", "Other Name"]);
    online = true;
    upload!.retry();
    await settle();
    expect(upload!.status).toBe("done");
    void vm.form.submit();
    await settle();
    expect([vm.form.error, vm.form.values.name, onSaved.mock.calls.length]).toEqual(["Your changes are not saved yet. Try again in a moment.", "Other Name", 0]);
  });

  it("explains photos that cannot be opened", async () => {
    const { vm } = editor({ makePicture: async () => { throw new Error("broken"); } });
    vm.choosePicture("avatar", picture("a.png"), null);
    await settle();
    expect([vm.hasRejected.value, vm.pictures.value]).toEqual([true, {}]);
  });
});

describe("friends page", () => {
  const open = async (people = fakePeople(), url = "/friends") => {
    const vm = new FriendsViewModel(learningPeople(people, relationships), relationships);
    screen = renderSignedIn(() => FriendsScreen(vm, toFriendSection(rememberQuery("tab")), unreadCounts.current.value.friendRequests), url);
    await settle();
    return vm;
  };
  const badge = () => find("Friend requests" + (unreadCounts.current.value.friendRequests || "")) !== undefined;

  it("follows ?tab= and counts waiting requests, also those on later pages", async () => {
    unreadCounts.change({ friendRequests: 41 });
    await open();
    expect(text()).toContain("Person 8");
    expect([unreadCounts.current.value.friendRequests, badge()]).toEqual([41, true]);
    find("Accept").click();
    flushSync();
    // Before the server has answered.
    expect([unreadCounts.current.value.friendRequests, badge()]).toEqual([40, true]);
    await settle();
    expect(text()).toContain("You are now friends");
    await press("Suggestions");
    expect([location.search, text().includes("Person 7")]).toEqual(["?tab=suggestions", true]);
    await press("All friends");
    expect([location.search, text().includes("Person 5")]).toEqual(["?tab=all", true]);
  });

  it("loads a list when its section is opened, page after page, and again when pulled", async () => {
    const requests = vi.fn(async ({ cursor }: { cursor: string | null }) =>
      (cursor ? page(request(29)) : { items: [27, 28].map(request), nextCursor: "next" }));
    const suggestions = vi.fn(fakePeople().suggestions);
    const vm = await open(fakePeople({ requests, suggestions }));
    expect([requests.mock.calls.length, suggestions.mock.calls.length]).toEqual([1, 0]);
    vm.requests.loadMore();
    await settle();
    expect(["Person 27", "Person 28", "Person 29"].every((name) => text().includes(name))).toBe(true);
    await press("Accept");
    requests.mockResolvedValue(page(request(28)));
    await press("Refresh");
    expect([text().includes("Person 27"), text().includes("Person 28")]).toEqual([false, true]);
    await press("Suggestions");
    expect(suggestions).toHaveBeenCalledOnce();
  });

  it("shows empty and failed states", async () => {
    await open(fakePeople({ requests: async () => page() }));
    expect(text()).toContain("No new requests");
    screen!.dispose();
    await open(fakePeople({ suggestions: async () => { throw new Error("cut off"); } }), "/friends?tab=suggestions");
    expect(find("Try again")).toBeTruthy();
  });
});

describe("settings", () => {
  it("checks the new password before sending it", () => {
    expect(validatePasswordForm({ current: "", next: "short", repeated: "other" })).toEqual({ current: "required", next: "too_short", repeated: "invalid" });
    expect(validatePasswordForm({ current: "a", next: "long-enough", repeated: "long-enough" })).toEqual({});
  });

  it("marks a wrong current password, and empties the form after success", async () => {
    let right = false;
    const vm = new ChangePasswordViewModel({
      changePassword: async () => (right ? { outcome: "ok" } : { outcome: "invalid", errors: { current: "wrong" } }),
    });
    const onSignOut = vi.fn();
    screen = renderSignedIn(() => SettingsScreen(vm, new PasskeysViewModel(fakePasskeys()), onSignOut), "/settings");
    vm.edit({ current: "old", next: "long-enough", repeated: "long-enough" });
    vm.submit();
    await settle();
    expect(text()).toContain("This is not your current password.");
    right = true;
    vm.submit();
    await settle();
    expect([vm.form.value.current, text().includes("Your password was changed.")]).toEqual(["", true]);

    const choices = (label: string) => [...screen!.container.querySelectorAll<HTMLElement>(`[role=radiogroup][aria-label="${label}"] [role=radio]`)];
    expect(choices("Language").map((m) => [m.textContent, m.getAttribute("aria-checked")])).toEqual([["English", "true"], ["Bahasa Indonesia", "false"]]);
    const modes = choices("Colors");
    expect([...modes].map((m) => [m.textContent, m.getAttribute("aria-checked")])).toEqual([["Match the device", "true"], ["Light", "false"], ["Dark", "false"]]);
    modes[2].click();
    flushSync();
    expect(modes[2].getAttribute("aria-checked")).toBe("true");
    expect(document.documentElement.dataset.theme).toBe("dark");
    find("Sign out").click();
    expect(onSignOut).toHaveBeenCalledOnce();
    choices("Language")[1].click();
    await settle();
    expect([location.pathname, deviceSettings.current.value.language]).toEqual(["/id/settings", "id"]);
  });
});

describe("passkeys", () => {
  const made = { id: "abc", createdAt: "2026-12-01T08:00:00.000Z", lastUsedAt: null };

  it("adds one, lists it, and removes it after a question", async () => {
    let kept = [] as (typeof made)[];
    const remove = vi.fn(async () => { kept = []; });
    const vm = new PasskeysViewModel(fakePasskeys({ list: async () => kept, add: async () => { kept = [made]; return null; }, remove }));
    screen = renderSignedIn(() => PasskeySettings(vm));
    await settle();
    find("Add a passkey").click();
    await settle();
    expect(text()).toContain("The passkey is ready.");
    expect(text()).toContain("Not used yet");
    const button = screen.container.querySelector<HTMLElement>('li button[aria-label^="Remove: Made on"]')!;
    button.click();
    flushSync();
    expect(remove).not.toHaveBeenCalled();
    [...document.querySelectorAll<HTMLElement>("dialog[open] button")].find((b) => b.textContent === "Remove")!.click();
    await settle();
    expect(remove).toHaveBeenCalledWith("abc");
    expect(screen.container.querySelector("li")).toBeNull();
  });

  it.each<[PasskeyProblem, string | null]>([
    ["exists", "This device has a passkey for your account already."], ["unavailable", "The server did not answer."], ["cancelled", null],
  ])("says what went wrong: %s", async (problem, message) => {
    const vm = new PasskeysViewModel(fakePasskeys({ add: async () => problem }));
    screen = renderSignedIn(() => PasskeySettings(vm));
    vm.add();
    await settle();
    const alert = screen.container.querySelector("[role=alert]");
    if (message) expect(alert?.textContent).toContain(message);
    else expect(alert).toBeNull();
    expect(vm.isAdding.value).toBe(false);
  });
});

describe("people repository", () => {
  const create = (respond: (url: string, init: RequestInit) => Response) => {
    const fetch = vi.fn(async (url: string, init: RequestInit) => respond(url, init));
    return { fetch, people: createPeopleApiRepository(createHttpClient({ baseUrl: "", retries: 0, fetch })) };
  };
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

  it("speaks the addresses of the contract", async () => {
    const { people, fetch } = create(() => json({ items: [], nextCursor: null, relationship: "none" }));
    await people.friendsOf("a b", { query: "x", cursor: "c" });
    await people.suggestions({ cursor: null });
    await people.connect(3);
    await people.disconnect(3);
    expect(fetch.mock.calls.map(([url, init]) => `${init.method} ${url}`)).toEqual([
      "GET /api/users/a%20b/friends?cursor=c&query=x", "GET /api/friends/suggestions", "PUT /api/friends/3", "DELETE /api/friends/3",
    ]);
  });

  it("turns expected failures into results", async () => {
    expect(await create(() => json({}, 404)).people.profile("nobody")).toBeNull();
    expect(await create(() => json({ error: "invalid", fields: { name: "required" } }, 422)).people.updateProfile({ name: "" }))
      .toEqual({ outcome: "invalid", errors: { name: "required" } });
    await expect(create(() => json({}, 500)).people.profile("nobody")).rejects.toThrow();
  });
});

