import { CompositionLocalProvider, flushSync, type Content } from "compose-typescript";
import { renderWithRouter } from "compose-typescript/testing";
import type { Me, PersonCard, Post, UserSummary } from "rukun-contract";
import { LoadingTexts } from "../src/presentation/shared/loading-texts.ts";
import { LocalMe } from "../src/presentation/shell/locals.ts";
import { LOCALES } from "../src/resources/locales.ts";

export const person = (id: number, more: Partial<PersonCard> = {}): PersonCard => ({
  id, username: `person.${id}`, name: `Person ${id}`, avatarUrl: `/a/${id}.svg`, isOnline: false,
  relationship: "none", mutualFriendCount: 0, mutualAvatars: [], ...more,
});
export const summary = (id: number): UserSummary => ({ id, username: `person.${id}`, name: `Person ${id}`, avatarUrl: `/a/${id}.svg`, isOnline: false });
export const me: Me = { ...summary(1), email: "me@example.test", coverUrl: "/c.svg" };
export const post = (id: number, more: Partial<Post> = {}): Post => ({
  id, author: summary(2), audience: "public", text: `Post ${id}`, background: null, feeling: null, location: null, media: [], group: null,
  shared: null, createdAt: new Date().toISOString(), editedAt: null, reactions: { total: 0, top: [], mine: null }, commentCount: 0,
  shareCount: 0, isSaved: false, isMine: false, canDelete: more.isMine ?? false, ...more,
});

/** Renders one screen as the signed-in user. Remember to call dispose(). */
export const renderSignedIn = (content: Content, url = "/") =>
  renderWithRouter(() => CompositionLocalProvider([LocalMe.provides(me)], () => LoadingTexts(content)), { url, i18n: { locales: LOCALES } });

/** Lets promises finish and applies the state changes they made. */
export const settle = async (millis = 0) => {
  await new Promise((done) => setTimeout(done, millis));
  flushSync();
};
