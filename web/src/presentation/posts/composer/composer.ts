import { DisposableEffect, Modifier, remember, rememberViewModel, type MutableState } from "compose-typescript";
import { Dialog } from "compose-typescript/ui";
import type { PickedFiles } from "compose-typescript/files";
import type { PostDraft } from "../../../domain/posts/post-draft.ts";
import { stringResource } from "../../../resources/posts/strings.ts";
import { stringResource as dialogString } from "../../../resources/posts/dialogs/strings.ts";
import { rememberMe } from "../../shell/locals.ts";
import type { LazyDialogProps } from "../shared/lazy-dialog.ts";
import type { PostServices } from "../store/post-overlays.ts";
import { ComposerDialog } from "./composer-dialog.ts";
import { ComposerViewModel } from "./composer-view-model.ts";
import { DiscardDialog } from "./discard-dialog.ts";

export interface ComposerProps extends LazyDialogProps {
  services: PostServices;
  groupSlug?: string;
  draft: MutableState<PostDraft>;
  /** Files that were chosen before the dialog was open. */
  picked: PickedFiles | null;
}

export const Composer = (p: ComposerProps) => {
  const me = rememberMe();
  /** Closing belongs to the dialog, while the ViewModel only lives as long as its content. */
  const active = remember(() => ({ vm: null as ComposerViewModel | null }));
  Dialog({
    open: p.open, onDismissRequest: () => (active.vm ? active.vm.close() : p.onClose()), label: dialogString("composer_title"), modifier: Modifier.padding(0),
  }, () => {
    const vm = rememberViewModel(() => new ComposerViewModel(p.services, { groupSlug: p.groupSlug, draft: p.draft, onDone: p.onClose }));
    active.vm = vm;
    DisposableEffect(vm, () => { if (p.picked) vm.attachments.add(p.picked); });
    ComposerDialog(vm, me, stringResource("composer_prompt", me.name.split(" ")[0]));
    DiscardDialog({ open: vm.isAskingToDiscard.value, onKeep: () => vm.keepWriting(), onDiscard: () => vm.discard(), isUnsaved: vm.isUnsaved });
  });
};
