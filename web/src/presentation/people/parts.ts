import { lazyComposable } from "compose-typescript";
import { DialogMissing } from "../shared/on-demand.ts";
import { ErrorNotice, PostSkeletons, RowSkeletons } from "../shared/states.ts";

/** Shown once ProfileViewModel has the form, and that comes from the same file, so the code is always there already. */
export const EditProfileDialog = lazyComposable(() => import("./profile-editor.ts").then((m) => m.EditProfileDialog));

/** Starts to download together with the profile instead of before it. */
export const ProfileFeed = lazyComposable(() => import("../posts/post-feed.ts").then((m) => m.PostFeed), {
  placeholder: () => PostSkeletons(), error: (_, retry) => ErrorNotice(retry),
});

/** A list with a field to search in it. */
export const SearchablePeople = lazyComposable(() => import("./searchable-people.ts").then((m) => m.SearchablePeople), {
  placeholder: () => RowSkeletons(), error: (_, retry) => ErrorNotice(retry),
});

/** Photos by year and month. */
export const PhotoAlbums = lazyComposable(() => import("./photo-albums.ts").then((m) => m.PhotoAlbums), {
  placeholder: () => PostSkeletons(1), error: (_, retry) => ErrorNotice(retry),
});

export const FriendQuestion = lazyComposable(() => import("./friend-question.ts").then((m) => m.FriendQuestion), { error: DialogMissing });
