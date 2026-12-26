import {
  Alignment, Column, Element, FocusRequester, Modifier, Row, flushSync, mutableStateOf, remember, rememberLocale, type MutableState,
} from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import type { Comment } from "rukun-contract";
import { stringResource as commonString } from "../../../resources/common/strings.ts";
import { stringResource } from "../../../resources/posts/comments/strings.ts";
import { AvatarLink, PersonLink } from "../../shared/avatar.ts";
import { formatDateTime, rememberTimeAgo } from "../../shared/time.ts";
import { Type } from "../../theme/theme.ts";
import { PostText } from "../card/post-text.ts";
import { ReactionTotal } from "../card/post-summary.ts";
import { ReactionControl } from "../reactions/reaction-control.ts";
import { countText } from "../shared/count-text.ts";
import { textButton } from "../shared/look.ts";
import type { PostOverlays } from "../store/post-overlays.ts";
import { CommentInput } from "./comment-input.ts";
import { ThreadList } from "./comment-section.ts";
import type { CommentsViewModel } from "./comments-view-model.ts";

export const CommentItem = (comment: Comment, vm: CommentsViewModel, overlays: PostOverlays) => {
  const isReply = comment.parentId !== null;
  const focusRequests = remember(() => mutableStateOf(0));
  const { comments } = overlays.services;

  Row({
    modifier: Modifier.fillMaxWidth().css({ gap: "8px" }).attr("role", "group").semantics(stringResource("comment_from", comment.author.name)), verticalAlignment: Alignment.Top,
  }, () => {
    AvatarLink(comment.author, { size: isReply ? 24 : 32 });
    Column({ modifier: Modifier.weight(1).css({ gap: "2px" }) }, () => {
      Column({ modifier: Modifier.background(Colors.background).borderRadius(16).padding({ horizontal: 12, vertical: 8 }).widthIn({ max: "100%" }) }, () => {
        PersonLink(comment.author);
        PostText(comment.text);
      });
      Row({ modifier: Modifier.padding({ left: 8 }).color(Colors.muted).css({ gap: "8px" }), wrap: true, verticalAlignment: Alignment.CenterVertically }, () => {
        CommentTime(comment.createdAt);
        ReactionControl({ mine: comment.reactions.mine, onReact: (kind) => vm.react(comment, kind), look: "inline", shift: isReply ? 112 : 80 });
        if (!isReply) {
          SmallButton(stringResource("reply_action"), () => {
            vm.openReplies(comment);
            focusRequests.value++;
          });
        }
        if (comment.canDelete) DeleteButton(() => void vm.remove(comment));
        ReactionTotal(comment.reactions, () => overlays.open({ kind: "reactors", load: (signal) => comments.reactors(comment.id, signal) }), 16);
      });
      if (!isReply) Replies(comment, vm, overlays, focusRequests);
    });
  });
};

const Replies = (comment: Comment, vm: CommentsViewModel, overlays: PostOverlays, focusRequests: MutableState<number>) => {
  const locale = rememberLocale();
  const thread = vm.repliesTo(comment);
  if (comment.replyCount > 0) {
    SmallButton(thread ? stringResource("reply_hide") : countText("reply_show", comment.replyCount, locale), () => {
      focusRequests.value = 0;
      if (thread) vm.closeReplies(comment);
      else vm.openReplies(comment);
    }, { expanded: String(thread !== null) });
  }
  if (!thread) return;
  ThreadList(vm, thread, overlays);
  CommentInput(vm, thread, stringResource("reply_write", comment.author.name), focusRequests);
};

const CommentTime = (iso: string) => {
  const locale = rememberLocale();
  Text(rememberTimeAgo(iso, locale), { as: "time", style: Type.small, modifier: Modifier.attr("datetime", iso).attr("title", formatDateTime(iso, locale)) });
};

const SmallButton = (label: string, onClick: () => void, { expanded, focus }: { expanded?: string; focus?: FocusRequester } = {}) => {
  Element("button", { modifier: focus ? textButton.focusRequester(focus) : textButton, attrs: { type: "button", "aria-expanded": expanded }, on: { click: () => onClick() } }, () =>
    Text(label, { style: { ...Type.small, fontWeight: 600 } }));
};

/** Asks once more on the same spot, because a deleted comment cannot be brought back. */
const DeleteButton = (onDelete: () => void) => {
  const asking = remember(() => mutableStateOf(false));
  const [remove, keep] = [remember(() => new FocusRequester()), remember(() => new FocusRequester())];
  const ask = (isAsking: boolean) => {
    asking.value = isAsking;
    flushSync();
    // On the safe answer, so pressing Enter twice deletes nothing.
    (isAsking ? keep : remove).requestFocus();
  };
  if (!asking.value) {
    SmallButton(commonString("delete"), () => ask(true), { focus: remove });
    return;
  }
  Row({ modifier: Modifier.attr("role", "group").semantics(stringResource("comment_delete_ask")).css({ gap: "8px" }), verticalAlignment: Alignment.CenterVertically }, () => {
    Text(stringResource("comment_delete_ask"), { style: Type.small, color: Colors.onSurface });
    SmallButton(commonString("delete"), onDelete);
    SmallButton(commonString("cancel"), () => ask(false), { focus: keep });
  });
};
