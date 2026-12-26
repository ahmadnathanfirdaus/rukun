import { rememberNavigationBlocker } from "compose-typescript";
import { AlertDialog } from "compose-typescript/ui";
import { stringResource } from "../../../resources/posts/dialogs/strings.ts";

export interface DiscardDialogProps {
  open: boolean;
  onKeep: () => void;
  onDiscard: () => void;
  /** There is something that will not come back, so leaving the page asks as well. */
  isUnsaved: boolean;
}
/** Asked before losing what was written or chosen. */
export const DiscardDialog = (p: DiscardDialogProps) => {
  const blocker = rememberNavigationBlocker(p.isUnsaved);
  AlertDialog({
    open: p.open || blocker.pending !== null, destructive: true,
    onDismissRequest: () => {
      blocker.stay();
      p.onKeep();
    },
    onConfirm: () => {
      // First, because without a draft there is nothing left to hold the person here.
      blocker.proceed();
      p.onDiscard();
    },
    title: stringResource("discard_title"), text: stringResource("discard_body"),
    confirmLabel: stringResource("discard_confirm"), dismissLabel: stringResource("discard_keep"),
  });
};
