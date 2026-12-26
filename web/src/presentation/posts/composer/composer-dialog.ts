import { Alignment, Arrangement, Column, Grid, Modifier, Row } from "compose-typescript";
import { Colors, Select, Text, TextField } from "compose-typescript/ui";
import type { Feeling, Me } from "rukun-contract";
import { FEELINGS, LOCATION_LIMIT, TEXT_LIMIT } from "../../../domain/posts/post-draft.ts";
import { stringResource } from "../../../resources/posts/strings.ts";
import { stringResource as dialogString } from "../../../resources/posts/dialogs/strings.ts";
import { Avatar } from "../../shared/avatar.ts";
import { ActionButton } from "../../shared/buttons.ts";
import { Icons } from "../../shared/icons.ts";
import { Type } from "../../theme/theme.ts";
import { AttachmentList } from "../media/attachment-list.ts";
import { MediaDropArea } from "../media/drop-area.ts";
import { AudienceSelect } from "../shared/audience-select.ts";
import { AudienceIcon } from "../shared/audience.ts";
import { painted } from "../shared/backgrounds.ts";
import { DialogHeader } from "../shared/dialog-header.ts";
import { MessageField } from "../shared/message-field.ts";
import { BackgroundPicker } from "./background-picker.ts";
import type { ComposerViewModel } from "./composer-view-model.ts";

export const ComposerDialog = (vm: ComposerViewModel, me: Me, prompt: string) => {
  MediaDropArea(vm.attachments, (choose) => Fields(vm, me, prompt, choose));
};

const Fields = (vm: ComposerViewModel, me: Me, prompt: string, choose: () => void) => {
  const draft = vm.draft.value;
  const { background } = vm;
  Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(14) }, () => {
    DialogHeader(dialogString("composer_title"), () => vm.close());
    Row({ modifier: Modifier.fillMaxWidth().css({ gap: "10px" }), verticalAlignment: Alignment.CenterVertically }, () => {
      Avatar(me);
      Column({ modifier: Modifier.weight(1).css({ gap: "4px" }) }, () => {
        Text(me.name, { style: Type.strong });
        if (vm.groupSlug) AudienceIcon("group");
        else AudienceSelect(draft.audience, (audience) => vm.edit({ audience }));
      });
    });
    MessageField({
      label: prompt, value: draft.text, onValueChange: (text) => vm.edit({ text }),
      modifier: background
        ? painted(background).padding({ horizontal: 20, vertical: 48 }).css({ "text-align": "center", "font-size": "1.5rem", "font-weight": "700" })
        : undefined,
    });
    if (vm.backgroundAllowed) BackgroundPicker(draft.background, (next) => vm.edit({ background: next }), true);
    AttachmentList(vm.attachments);
    Grid({ columns: { base: 1, sm: 2 }, gap: 12 }, () => {
      Select({
        label: dialogString("feeling_label"), placeholder: dialogString("feeling_none"), value: draft.feeling ?? "",
        onValueChange: (feeling) => vm.edit({ feeling: (feeling || null) as Feeling | null }),
        options: FEELINGS.map((feeling) => ({ value: feeling, label: stringResource(`feeling_${feeling}`) })),
      });
      TextField({
        label: dialogString("composer_location"), placeholder: dialogString("composer_location_hint"), maxLength: LOCATION_LIMIT,
        value: draft.location, onValueChange: (location) => vm.edit({ location }),
      });
    });
    ActionButton({ label: stringResource("composer_photo"), icon: Icons.photo, onClick: choose });
    Problem(vm);
    ActionButton({
      label: dialogString(vm.isPublishing.value ? "composer_sending" : "composer_submit"), tone: "primary", enabled: vm.canPublish || vm.isPublishing.value, loading: vm.isPublishing.value,
      onClick: () => void vm.publish(), modifier: Modifier.fillMaxWidth(),
    });
  });
};

const Problem = (vm: ComposerViewModel) => {
  // Two problems are worth showing before the button is pressed, because they are the reason it cannot be pressed.
  const tooLong = vm.draft.value.text.trim().length > TEXT_LIMIT;
  const hasFailed = vm.attachments.items.some((item) => item.hasFailed);
  const problem = tooLong ? "too_long" : hasFailed ? "uploading" : vm.problem.value;
  if (!problem) return;
  Text(problem === "too_long" ? dialogString("composer_too_long", TEXT_LIMIT) : dialogString(`composer_${problem}`), {
    as: "p", style: Type.body, color: Colors.error, modifier: Modifier.attr("role", "alert"),
  });
};
