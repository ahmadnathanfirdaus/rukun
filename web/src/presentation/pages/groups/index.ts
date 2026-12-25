import { LaunchedEffect, rememberQuery, rememberViewModel, type PageMetaBuilder } from "compose-typescript";
import { groups } from "../../../di/communities.ts";
import { GROUP_CATEGORIES } from "../../../domain/communities/groups/group.ts";
import { getString } from "../../../resources/communities/groups/strings.ts";
import { GroupsScreen } from "../../communities/groups/groups-screen.ts";
import { GroupsViewModel } from "../../communities/groups/groups-view-model.ts";
import { rememberNavigate } from "../../communities/navigation.ts";
import { rememberNotify } from "../../communities/notices.ts";

export const meta: PageMetaBuilder = ({ locale }) => ({ title: `${getString(locale, "groups_title")} | Rukun` });

const GroupsPage = () => {
  const navigate = rememberNavigate();
  const notify = rememberNotify();
  const query = rememberQuery("category");
  const category = GROUP_CATEGORIES.find((c) => c === query) ?? null;
  const vm = rememberViewModel(() => new GroupsViewModel(groups, category, notify, (group) => navigate(`/groups/${group.slug}`)));
  LaunchedEffect(category, () => vm.showCategory(category));
  GroupsScreen(vm, category);
};
export default GroupsPage;
