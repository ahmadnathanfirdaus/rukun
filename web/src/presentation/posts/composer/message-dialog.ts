import { Arrangement, Column, Modifier, rememberViewModel } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import type { Audience } from "rukun-contract";
import { stringResource } from "../../../resources/posts/dialogs/strings.ts";
import { ActionButton } from "../../shared/buttons.ts";
import { Type } from "../../theme/theme.ts";
import { AudienceSelect } from "../shared/audience-select.ts";
import { DialogHeader } from "../shared/dialog-header.ts";
import { MessageField } from "../shared/message-field.ts";
import { MessageViewModel } from "./message-view-model.ts";

export interface MessageDialogProps {
  title: string;
  label: string;
  submitLabel: string;
  initial: { text: string; audience: Audience };
  textRules: { required: boolean; limit: number };
  /** Posts in a group are always for its members. */
  showAudience: boolean;
  onSubmit: (message: { text: string; audience: Audience }) => Promise<void>;
  onClose: () => void;
}

/** Content of the dialogs that edit and share a post. */
export const MessageDialog = (p: MessageDialogProps) => {
  const vm = rememberViewModel(() => new MessageViewModel(p.initial, p.onSubmit, p.onClose, p.textRules));
  const tooLong = vm.isTooLong;
  Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(14) }, () => {
    DialogHeader(p.title, p.onClose);
    if (p.showAudience) AudienceSelect(vm.audience.value, (audience) => { vm.audience.value = audience; });
    MessageField({ label: p.label, value: vm.text.value, onValueChange: (text) => { vm.text.value = text; } });
    if (tooLong || vm.status.value === "failed") {
      Text(tooLong ? stringResource("composer_too_long", p.textRules.limit) : stringResource("composer_failed"), {
        as: "p", style: Type.body, color: Colors.error, modifier: Modifier.attr("role", "alert"),
      });
    }
    ActionButton({
      label: vm.status.value === "sending" ? stringResource("composer_sending") : p.submitLabel, tone: "primary", enabled: vm.canSubmit,
      onClick: () => void vm.submit(), modifier: Modifier.fillMaxWidth(),
    });
  });
};
