import { AlertDialog } from "compose-typescript/ui";
import { stringResource as common } from "../../resources/common/strings.ts";
import { stringResource } from "../../resources/people/strings.ts";

export interface FriendQuestionProps {
  question: "unfriend" | "decline";
  name: string;
  isOpen: boolean;
  /** The server has not answered yet. */
  isPending: boolean;
  onConfirm: () => void;
  onDismiss: () => void;
}
export const FriendQuestion = (p: FriendQuestionProps) => {
  AlertDialog({
    open: p.isOpen, loading: p.isPending, destructive: true, dismissOnBack: true,
    title: stringResource(`${p.question}_title`, p.name), text: stringResource(`${p.question}_body`),
    confirmLabel: stringResource(`friend_${p.question}`), dismissLabel: common("cancel"), onConfirm: p.onConfirm, onDismissRequest: p.onDismiss,
  });
};
