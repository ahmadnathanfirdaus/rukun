import { rememberQuery, type PageMetaBuilder, type PageProps } from "compose-typescript";
import { people, relationships } from "../../di/people.ts";
import { session } from "../../di/session.ts";
import { ProfileFeed } from "../people/parts.ts";
import { ProfileScreen } from "../people/profile-screen.ts";
import { ProfileViewModel, toProfileTab } from "../people/profile-view-model.ts";
import { rememberRetainedViewModel } from "../people/retained-view-model.ts";

export const meta: PageMetaBuilder = ({ params }) => ({ title: `${params.username} | Rukun` });

const ProfilePage = ({ params }: PageProps) => {
  const tab = toProfileTab(rememberQuery("tab"));
  const vm = rememberRetainedViewModel(params.username, () => {
    // Most visits read the posts, so their code need not wait for the answer about the person.
    if (tab === "posts") void ProfileFeed.preload();
    return new ProfileViewModel(params.username, {
      people, relationships, onMeChanged: (change) => session.updateMe(change),
      loadEditor: async () => (await import("../people/profile-editor.ts")).createProfileEditor,
    });
  });
  ProfileScreen(vm, tab);
};
export default ProfilePage;
