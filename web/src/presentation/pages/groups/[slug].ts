import { rememberQuery, rememberViewModel, type PageMetaBuilder, type PageProps } from "compose-typescript";
import { groups } from "../../../di/communities.ts";
import { getString } from "../../../resources/communities/groups/strings.ts";
import { GroupScreen, parseGroupTab } from "../../communities/groups/group-screen.ts";
import { GroupViewModel } from "../../communities/groups/group-view-model.ts";
import { rememberNotify } from "../../communities/notices.ts";

export const meta: PageMetaBuilder = ({ locale }) => ({ title: `${getString(locale, "groups_title")} | Rukun` });

const GroupPage = ({ params }: PageProps) => {
  const notify = rememberNotify();
  const vm = rememberViewModel(() => new GroupViewModel(groups, params.slug, notify));
  GroupScreen(vm, parseGroupTab(rememberQuery("tab")));
};
export default GroupPage;
