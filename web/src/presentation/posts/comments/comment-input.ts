import { Alignment, DisposableEffect, Element, Icon, Modifier, Row, rememberElementRef, type State } from "compose-typescript";
import { Colors, IconButton } from "compose-typescript/ui";
import { COMMENT_LIMIT } from "../../../domain/posts/comment.ts";
import { stringResource } from "../../../resources/posts/comments/strings.ts";
import { Avatar } from "../../shared/avatar.ts";
import { Icons } from "../../shared/icons.ts";
import { rememberMe } from "../../shell/locals.ts";
import { Type } from "../../theme/theme.ts";
import { pill } from "../shared/look.ts";
import type { CommentThread } from "./comment-thread.ts";
import type { CommentsViewModel } from "./comments-view-model.ts";

/** Enter sends, Shift+Enter starts a new line. Every new focus request moves the cursor here. */
export const CommentInput = (vm: CommentsViewModel, thread: CommentThread, label: string, focusRequests: State<number>) => {
  const field = rememberElementRef<HTMLTextAreaElement>();
  const me = rememberMe();
  const requests = focusRequests.value;
  const canSend = thread.draft.value.trim() !== "" && !thread.isSending.value;

  Row({ modifier: Modifier.fillMaxWidth().css({ gap: "8px" }), verticalAlignment: Alignment.Top }, () => {
    Avatar(me, { size: 32 });
    Row({ modifier: pill.padding(0).weight(1), verticalAlignment: Alignment.Bottom }, () => {
      Element("textarea", {
        ref: field,
        modifier: Modifier.weight(1).padding({ left: 14, vertical: 9 }).heightIn({ max: 180 }).borderRadius(20)
          .css({ border: "0", background: "none", resize: "none", "field-sizing": "content", "font-size": Type.body.fontSize, "line-height": "1.34" })
          .attr("enterkeyhint", "send"),
        value: thread.draft.value,
        attrs: {
          "aria-label": label, placeholder: label, rows: 1, maxlength: COMMENT_LIMIT,
          // Not disabled while sending, because that would throw the cursor out of the field.
          readonly: thread.isSending.value,
        },
        on: {
          input: (e) => { thread.draft.value = e.currentTarget.value; },
          keydown: (e) => {
            if (e.key !== "Enter" || e.shiftKey || e.isComposing) return;
            e.preventDefault();
            void vm.send(thread);
          },
        },
      });
      IconButton({
        contentDescription: stringResource("comment_send"), enabled: canSend, onClick: () => void vm.send(thread),
        modifier: Modifier.size(38).heightIn({ min: 38 }).borderRadius("50%").color(Colors.primary),
      }, () => Icon(Icons.send, { size: 18 }));
    });
  });

  DisposableEffect(requests, () => {
    if (requests > 0) field.current?.focus();
  });
};
