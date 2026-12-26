import { Alignment, Element, Icon, Modifier, Row, mutableStateOf, remember, rememberSaveable, type ModifierChain } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import { stringResource } from "../../../resources/posts/strings.ts";
import { Card } from "../../shared/card.ts";
import { Icons } from "../../shared/icons.ts";
import { Type } from "../../theme/theme.ts";
import { CommentSection, PostDialogs } from "../parts.ts";
import { ReactionControl } from "../reactions/reaction-control.ts";
import { barButton } from "../shared/look.ts";
import { preloadOnIntent } from "../../shared/on-demand.ts";
import type { PostEntry } from "../store/post-entry.ts";
import type { PostOverlays } from "../store/post-overlays.ts";
import { canShare, type PostStore } from "../store/post-store.ts";
import { MediaGrid } from "./media-grid.ts";
import { PostBody } from "./post-body.ts";
import { PostHeader } from "./post-header.ts";
import { PostMenu, SaveButton } from "./post-menu.ts";
import { PostSummary } from "./post-summary.ts";
import { SharedPost } from "./shared-post.ts";

/**
 * One post with everything that belongs to it. Both arguments stay the same object for as long as the post is shown,
 * so a list can recompose without touching cards whose post did not change. Reactions and numbers are only read by the
 * parts that show them.
 * `full` is for the page of a single post: nothing is folded and the comments are open.
 */
export const PostCard = (entry: PostEntry, overlays: PostOverlays, full = false) => {
  const post = entry.content.value;
  // Still open when the card comes back into sight, or after a reload.
  const commentsOpen = rememberSaveable(() => mutableStateOf(full));
  /** Counts clicks on "Comment", each of which moves the focus into the field. */
  const focusRequests = remember(() => mutableStateOf(0));

  Card(() => {
    Row({ modifier: Modifier.fillMaxWidth().padding({ horizontal: 16, top: 12 }).css({ gap: "8px" }), verticalAlignment: Alignment.Top }, () => {
      PostHeader(post);
      SaveButton(entry, overlays);
      PostMenu(entry, overlays);
    });
    PostBody(post, 16, full);
    MediaGrid(entry, overlays);
    if (post.shared) SharedPost(post.shared, overlays);
    PostSummary(entry, overlays, () => { commentsOpen.value = !commentsOpen.value; });
    Row({ modifier: Modifier.margin({ horizontal: 4 }).padding({ vertical: 4 }).css({ "align-self": "stretch", "border-top": `1px solid ${Colors.outline}`, gap: "4px" }) }, () => {
      LikeButton(entry, overlays.services.store);
      BarButton(Icons.comment, stringResource("comment_action"), () => {
        commentsOpen.value = true;
        focusRequests.value++;
      }, commentsIntent);
      if (canShare(post)) BarButton(Icons.share, stringResource("share_action"), () => overlays.open({ kind: "share", entry }), dialogIntent);
    });
    if (commentsOpen.value) CommentSection(entry.id, overlays, focusRequests);
  }, Modifier.padding(0).attr("role", "article").semantics(stringResource("post_label", post.author.name)));
};

const commentsIntent = preloadOnIntent(CommentSection), dialogIntent = preloadOnIntent(PostDialogs);

const LikeButton = (entry: PostEntry, store: PostStore) => {
  ReactionControl({ mine: entry.reactions.value.mine, onReact: (kind) => store.react(entry, kind), look: "bar" });
};

const BarButton = (icon: string | string[], label: string, onClick: () => void, intent: ModifierChain) => {
  Element("button", { modifier: barButton.weight(1).color(Colors.muted).then(intent), attrs: { type: "button" }, on: { click: () => onClick() } }, () => {
    Icon(icon, { size: 20 });
    Text(label, { style: Type.strong });
  });
};
