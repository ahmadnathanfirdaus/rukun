import type { ModifierChain } from "compose-typescript";
import type { Profile } from "rukun-contract";
import { stringResource as common } from "../../resources/common/strings.ts";
import { ActionButton } from "../shared/buttons.ts";
import { messages } from "../shell/locals.ts";
import { EditProfileDialog } from "./parts.ts";
import { onIntent } from "../shared/on-demand.ts";
import type { ProfileViewModel } from "./profile-view-model.ts";

/** Opens the form for the own profile, which is a download of its own. */
export const EditButton = (vm: ProfileViewModel, profile: Profile, p: { label: string; icon?: string | string[]; modifier?: ModifierChain }) => {
  const failed = common("load_failed");
  const edit = async () => {
    if (!(await vm.startEditing(profile))) messages.show(failed);
  };
  ActionButton({
    label: p.label, icon: p.icon, loading: vm.isOpeningEditor.value, onClick: () => void edit(), modifier: onIntent(EditProfileDialog.preload).then(p.modifier),
  });
};
