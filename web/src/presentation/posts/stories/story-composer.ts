import { Arrangement, Column, Modifier, remember, rememberViewModel } from "compose-typescript";
import { Colors, Dialog, Text } from "compose-typescript/ui";
import type { NewStory } from "rukun-contract";
import { STORY_TEXT_LIMIT } from "../../../domain/posts/story.ts";
import { stringResource } from "../../../resources/posts/strings.ts";
import { stringResource as dialogString } from "../../../resources/posts/dialogs/strings.ts";
import { ActionButton } from "../../shared/buttons.ts";
import { Icons } from "../../shared/icons.ts";
import { Type } from "../../theme/theme.ts";
import { BackgroundPicker } from "../composer/background-picker.ts";
import { DiscardDialog } from "../composer/discard-dialog.ts";
import { AttachmentList } from "../media/attachment-list.ts";
import { MediaDropArea } from "../media/drop-area.ts";
import { painted } from "../shared/backgrounds.ts";
import { DialogHeader } from "../shared/dialog-header.ts";
import { MessageField } from "../shared/message-field.ts";
import type { LazyDialogProps } from "../shared/lazy-dialog.ts";
import type { CreateUploads } from "../store/post-overlays.ts";
import { StoryComposerViewModel } from "./story-composer-view-model.ts";

export interface StoryComposerProps extends LazyDialogProps {
  createUploads: CreateUploads;
  create: (story: NewStory) => Promise<void>;
}

export const StoryComposer = ({ open, createUploads, create, onClose }: StoryComposerProps) => {
  /** Closing belongs to the dialog, while the ViewModel only lives as long as its content. */
  const active = remember(() => ({ vm: null as StoryComposerViewModel | null }));
  Dialog({
    open, onDismissRequest: () => (active.vm ? active.vm.close() : onClose()), label: stringResource("story_create"), modifier: Modifier.padding(0),
  }, () => {
    const vm = rememberViewModel(() => new StoryComposerViewModel(createUploads, create, onClose));
    active.vm = vm;
    MediaDropArea(vm.attachments, (choose) => Fields(vm, choose));
    DiscardDialog({ open: vm.isAskingToDiscard.value, onKeep: () => { vm.isAskingToDiscard.value = false; }, onDiscard: () => vm.discard(), isUnsaved: vm.isUnsaved });
  });
};

const Fields = (vm: StoryComposerViewModel, choose: () => void) => {
  const hasMedia = vm.attachments.items.length > 0;
  const isSending = vm.status.value === "sending";
  Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(14) }, () => {
    DialogHeader(stringResource("story_create"), () => vm.close());
    MessageField({
      label: dialogString("story_text"), placeholder: dialogString("story_text_hint"), value: vm.text.value,
      onValueChange: (text) => { vm.text.value = text.slice(0, STORY_TEXT_LIMIT); },
      modifier: hasMedia ? undefined : painted(vm.background.value).padding({ horizontal: 20, vertical: 56 })
        .css({ "text-align": "center", "font-size": "1.5rem", "font-weight": "700" }),
    });
    AttachmentList(vm.attachments);
    if (!hasMedia) {
      BackgroundPicker(vm.background.value, (background) => { if (background) vm.background.value = background; }, false);
      ActionButton({ label: dialogString("story_add_photo"), icon: Icons.photo, onClick: choose });
    }
    Text(dialogString("story_expiry"), { as: "p", style: Type.small, color: Colors.muted });
    if (vm.status.value === "failed") Text(dialogString("composer_failed"), { as: "p", style: Type.body, color: Colors.error, modifier: Modifier.attr("role", "alert") });
    ActionButton({
      label: dialogString(isSending ? "composer_sending" : "story_submit"), tone: "primary", enabled: vm.canSubmit || isSending, loading: isSending,
      onClick: () => void vm.submit(), modifier: Modifier.fillMaxWidth(),
    });
  });
};
