import { rememberViewModel, type PageMetaBuilder, type PageProps } from "compose-typescript";
import { account, passkeys } from "../../di/people.ts";
import { session } from "../../di/session.ts";
import { stringResource as common } from "../../resources/common/strings.ts";
import { getString } from "../../resources/people/settings/strings.ts";
import { ChangePasswordViewModel } from "../people/change-password-view-model.ts";
import { PasskeysViewModel } from "../people/passkeys-view-model.ts";
import { SettingsScreen } from "../people/settings-screen.ts";
import { messages } from "../shell/locals.ts";

export const meta: PageMetaBuilder = ({ locale }) => ({ title: `${getString(locale, "settings_title")} | Rukun` });

const SettingsPage = (_p: PageProps) => {
  const vm = rememberViewModel(() => new ChangePasswordViewModel(account));
  const failed = common("action_failed");
  const passkeyList = rememberViewModel(() => new PasskeysViewModel(passkeys));
  SettingsScreen(vm, passkeyList, () => void session.signOut().catch(() => messages.show(failed)));
};
export default SettingsPage;
