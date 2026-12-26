import type { Content } from "compose-typescript";
import { Icons } from "../shared/icons.ts";
import { AlertsArticle, AudienceArticle, FriendsArticle, GroupsArticle, KeyboardArticle, SellingArticle } from "./article-texts.ts";

/** In the order in which most people need them. The id is part of the address. */
export const ARTICLES = [
  { id: "friends", title: "friends_title", icon: Icons.friends, body: FriendsArticle },
  { id: "audience", title: "audience_title", icon: Icons.eye, body: AudienceArticle },
  { id: "groups", title: "groups_title", icon: Icons.shield, body: GroupsArticle },
  { id: "selling", title: "selling_title", icon: Icons.tag, body: SellingArticle },
  { id: "alerts", title: "alerts_title", icon: Icons.bell, body: AlertsArticle },
  { id: "keyboard", title: "keyboard_title", icon: Icons.settings, body: KeyboardArticle },
] as const satisfies readonly { id: string; title: string; icon: string | readonly string[]; body: Content }[];
export type Article = (typeof ARTICLES)[number];

export const findArticle = (id: string): Article | null => ARTICLES.find((article) => article.id === id) ?? null;
