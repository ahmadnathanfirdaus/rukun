import { rememberQuery, rememberViewModel, type PageMetaBuilder, type PageProps } from "compose-typescript";
import { people } from "../../../di/people.ts";
import { getString } from "../../../resources/people/code/strings.ts";
import { FriendCodeScreen } from "../../people/code/friend-code-screen.ts";
import { FriendCodeViewModel } from "../../people/code/friend-code-view-model.ts";
import { CenterColumn } from "../../shared/columns.ts";

export const meta: PageMetaBuilder = ({ locale }) => ({ title: `${getString(locale, "title")} | Rukun` });

const FriendCodePage = (_p: PageProps) => {
  const vm = rememberViewModel(() => new FriendCodeViewModel(people, location.origin));
  const given = rememberQuery("code");
  CenterColumn(() => FriendCodeScreen(vm, given), 860);
};
export default FriendCodePage;
