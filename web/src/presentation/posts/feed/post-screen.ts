import { LocalRouter, remember, rememberViewModel } from "compose-typescript";
import { stringResource } from "../../../resources/posts/strings.ts";
import { Card } from "../../shared/card.ts";
import { EmptyState, ErrorNotice, PostSkeletons } from "../../shared/states.ts";
import { PostCard } from "../card/post-card.ts";
import { CommentSection } from "../parts.ts";
import { rememberPostOverlays, type PostServices } from "../store/post-overlays.ts";
import { PostOverlayHost } from "../viewer/post-overlay-host.ts";
import { PostPageViewModel } from "./post-page-view-model.ts";
import { TitleOf } from "../../shared/page-title.ts";
import { HiddenText } from "../../shared/hidden-text.ts";

export const PostScreen = (id: number, services: PostServices) => {
  const vm = rememberViewModel(() => new PostPageViewModel(id, services.posts, services.store));
  const overlays = rememberPostOverlays(services);
  // The comments are open here, so their code can come together with the post.
  remember(() => void CommentSection.preload());
  PostOverlayHost(overlays, () => {
    const state = vm.entry.value;
    if (state.status === "loading") PostSkeletons(1);
    else if (state.status === "error") Card(() => ErrorNotice(() => vm.load()));
    else if (!state.data || state.data.isDeleted.value) MissingPost();
    else {
      const title = stringResource("post_label", state.data.content.value.author.name);
      TitleOf(title);
      HiddenText(title, "h1");
      PostCard(state.data, overlays, true);
    }
  });
};

const MissingPost = () => {
  const router = LocalRouter.current;
  Card(() => EmptyState({
    as: "h1", title: stringResource("post_missing"), body: stringResource("post_missing_body"), icon: "lock",
    action: { label: stringResource("post_missing_action"), onClick: () => router.navigate(router.href("/")) },
  }));
};
