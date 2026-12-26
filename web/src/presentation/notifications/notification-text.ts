import type { Notification } from "rukun-contract";
import { getString } from "../../resources/notifications/strings.ts";

/** Who did it: "Ani", or "Ani and 3 other people". */
const actorsOf = (locale: string, { actor, otherCount }: Notification): string => {
  if (!otherCount) return actor.name;
  return getString(locale, otherCount === 1 ? "actors_one_more" : "actors_more", actor.name, otherCount);
};

/** The whole sentence. For groups and events the excerpt is a name; everywhere else it is a quote. */
export const notificationText = (locale: string, n: Notification): string => {
  const actors = actorsOf(locale, n);
  const excerpt = n.excerpt?.trim();
  const quoting = (sentence: string) =>
    excerpt ? getString(locale, "with_quote", sentence, excerpt) : getString(locale, "without_quote", sentence);

  switch (n.kind) {
    case "friend_request":
    case "friend_accepted":
    case "birthday":
      return getString(locale, n.otherCount ? `${n.kind}_more` : n.kind, actors);
    case "group_post":
      return excerpt ? getString(locale, "group_post_in", actors, excerpt) : getString(locale, "group_post", actors);
    case "event_invite":
      return excerpt ? getString(locale, "event_invite_to", actors, excerpt) : getString(locale, "event_invite", actors);
    case "event_cancelled":
      return excerpt ? getString(locale, "event_cancelled_named", actors, excerpt) : getString(locale, "event_cancelled", actors);
    case "offer_received":
    case "offer_accepted":
    case "offer_declined":
    case "offer_done":
      return getString(locale, n.kind, actors, excerpt ?? getString(locale, "offer_item"));
    case "post_reaction":
      return quoting(getString(locale, n.reaction === "like" ? "post_like" : "post_reaction", actors));
    case "comment_reaction":
      return quoting(getString(locale, n.reaction === "like" ? "comment_like" : "comment_reaction", actors));
    default:
      return quoting(getString(locale, n.kind, actors));
  }
};

/** Cuts the sentence around the name, so the name can be bold wherever a language puts it. */
export const splitAtName = (sentence: string, name: string): [before: string, name: string, after: string] => {
  const at = sentence.indexOf(name);
  return at < 0 ? [sentence, "", ""] : [sentence.slice(0, at), name, sentence.slice(at + name.length)];
};
