import { rememberQuery, type PageMetaBuilder, type PageProps } from "compose-typescript";
import { unreadCounts } from "../../di/notifications.ts";
import { people, relationships } from "../../di/people.ts";
import { getString } from "../../resources/people/strings.ts";
import { FriendsScreen } from "../people/friends-screen.ts";
import { FriendsViewModel, toFriendSection } from "../people/friends-view-model.ts";
import { rememberRetainedViewModel } from "../people/retained-view-model.ts";

export const meta: PageMetaBuilder = ({ locale }) => ({ title: `${getString(locale, "friends_title")} | Rukun` });

const FriendsPage = (_p: PageProps) => {
  const vm = rememberRetainedViewModel("friends", () => new FriendsViewModel(people, relationships));
  FriendsScreen(vm, toFriendSection(rememberQuery("tab")), unreadCounts.current.value.friendRequests);
};
export default FriendsPage;
