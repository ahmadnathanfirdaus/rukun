import { Alignment, Arrangement, Element, Modifier, Row, key, rememberLocale } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import type { ReactionSummary } from "rukun-contract";
import { formatCount } from "../../shared/time.ts";
import { Type } from "../../theme/theme.ts";
import { ReactionIcon } from "../reactions/reaction-icon.ts";
import { CommentSection, PostDialogs } from "../parts.ts";
import { countText } from "../shared/count-text.ts";
import { textButton } from "../shared/look.ts";
import { preloadOnIntent } from "../../shared/on-demand.ts";
import type { PostEntry } from "../store/post-entry.ts";
import type { PostOverlays } from "../store/post-overlays.ts";

const reactorsButton = textButton.color(Colors.muted).then(preloadOnIntent(PostDialogs));
const commentsButton = textButton.then(preloadOnIntent(CommentSection));

/** Overlapping icons of the most used reactions with the total. Opens the list of names. */
export const ReactionTotal = (reactions: ReactionSummary, onOpen: () => void, iconSize = 18) => {
  const locale = rememberLocale();
  if (!reactions.total) return;
  Element("button", {
    modifier: reactorsButton, on: { click: () => onOpen() },
    attrs: { type: "button", "aria-label": countText("reactors_open", reactions.total, locale) },
  }, () => {
    Element("span", { modifier: Modifier.css({ display: "inline-flex" }) }, () => {
      reactions.top.forEach((kind, i) => key(kind, () => ReactionIcon(kind, {
        size: iconSize, modifier: Modifier.margin({ left: i ? -4 : 0 }).borderRadius("50%").css({ "box-shadow": `0 0 0 2px ${Colors.surface}` }),
      })));
    });
    Text(formatCount(reactions.total, locale), { style: Type.small });
  });
};

export const PostSummary = (entry: PostEntry, overlays: PostOverlays, onToggleComments: () => void) => {
  const locale = rememberLocale();
  const reactions = entry.reactions.value;
  const { commentCount, shareCount } = entry.counts.value;
  if (!reactions.total && !commentCount && !shareCount) return;
  Row({
    modifier: Modifier.fillMaxWidth().padding({ horizontal: 12 }).color(Colors.muted), wrap: true,
    horizontalArrangement: Arrangement.SpaceBetween, verticalAlignment: Alignment.CenterVertically,
  }, () => {
    ReactionTotal(reactions, () => overlays.open({ kind: "reactors", load: (signal) => overlays.services.posts.reactors(entry.id, signal) }));
    if (!commentCount && !shareCount) return;
    Row({ modifier: Modifier.margin({ left: "auto" }).css({ gap: "8px" }), verticalAlignment: Alignment.CenterVertically }, () => {
      if (commentCount) {
        Element("button", { modifier: commentsButton, attrs: { type: "button" }, on: { click: () => onToggleComments() } }, () =>
          Text(countText("comment_count", commentCount, locale), { style: Type.small }));
      }
      if (shareCount) Text(countText("share_count", shareCount, locale), { style: Type.small });
    });
  });
};
