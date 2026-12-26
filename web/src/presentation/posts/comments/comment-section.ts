import { Arrangement, Column, Element, LazyColumn, Modifier, keepFocusInside, rememberDelayedVisible, type State } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import { stringResource } from "../../../resources/posts/comments/strings.ts";
import { ErrorNotice, RowSkeletons } from "../../shared/states.ts";
import { Type } from "../../theme/theme.ts";
import { textButton } from "../shared/look.ts";
import type { PostOverlays } from "../store/post-overlays.ts";
import { CommentInput } from "./comment-input.ts";
import { CommentItem } from "./comment-item.ts";
import type { CommentThread } from "./comment-thread.ts";
import { CommentsViewModel } from "./comments-view-model.ts";

export const CommentSection = (postId: number, overlays: PostOverlays, focusRequests: State<number>) => {
  const { comments, store, notify } = overlays.services;
  const vm = overlays.commentsOf(postId, () => new CommentsViewModel(postId, comments, store, notify));
  Element("section", {
    modifier: Modifier.fillMaxWidth().padding({ horizontal: 16, bottom: 16 }).css({ display: "grid", gap: "12px" }).then(keepFocusInside()),
    attrs: { "aria-label": stringResource("comment_label") },
  }, () => {
    CommentInput(vm, vm.top, stringResource("comment_write"), focusRequests);
    ThreadList(vm, vm.top, overlays);
  });
};

/** The comments of one thread with loading, empty, and error states. Replies use it too. */
export const ThreadList = (vm: CommentsViewModel, thread: CommentThread, overlays: PostOverlays) => {
  const { pager } = thread;
  const comments = thread.comments.value;
  const isTop = thread.parentId === null;
  const isLoading = pager.refreshState.status === "loading" || pager.appendState.status === "loading";
  const showsLoading = rememberDelayedVisible(isLoading).value;
  Column({ modifier: Modifier.fillMaxWidth().css({ gap: "10px" }) }, () => {
    if (comments.length) {
      // Hundreds of comments only keep those near the screen on the page.
      LazyColumn({ label: stringResource(isTop ? "comment_label" : "reply_label"), verticalArrangement: Arrangement.spacedBy(10) }, ({ items }) => {
        items(comments, { key: (comment) => comment.id }, (comment) => CommentItem(comment, vm, overlays));
      });
    }
    if (showsLoading) RowSkeletons(isTop ? 2 : 1);
    else if (isLoading) return;
    else if (pager.error) ErrorNotice(pager.retry);
    else if (pager.hasMore) {
      Element("button", {
        modifier: textButton.color(Colors.muted), attrs: { type: "button" }, on: { click: () => pager.loadMore() },
      }, () => Text(stringResource(isTop ? "comment_more" : "reply_more"), { style: Type.strong }));
    } else if (!comments.length && isTop) Text(stringResource("comment_empty"), { as: "p", style: Type.body, color: Colors.muted });
  });
};
