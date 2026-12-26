import { rememberQuery, rememberViewModel, type PageMetaBuilder, type PageProps } from "compose-typescript";
import { groups } from "../../../../di/communities.ts";
import { groupCare, savedViewStorage } from "../../../../di/group-care.ts";
import { getString } from "../../../../resources/communities/group-care/strings.ts";
import { GroupCareScreen, parseCareTab } from "../../../communities/groups/care/group-care-screen.ts";
import { GroupCareViewModel } from "../../../communities/groups/care/group-care-view-model.ts";
import { rememberNotify } from "../../../communities/notices.ts";

export const meta: PageMetaBuilder = ({ locale }) => ({ title: `${getString(locale, "title")} | Rukun` });

const ManageGroupPage = ({ params }: PageProps) => {
  const notify = rememberNotify();
  const vm = rememberViewModel(() => new GroupCareViewModel({ slug: params.slug, groups, care: groupCare, views: savedViewStorage, notify }));
  GroupCareScreen(vm, params.slug, parseCareTab(rememberQuery("tab")));
};
export default ManageGroupPage;
