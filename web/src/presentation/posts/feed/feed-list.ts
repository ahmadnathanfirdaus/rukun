import { Column, DisposableEffect, Modifier, keepFocusInside } from "compose-typescript";
import { Colors, InfiniteList, Text } from "compose-typescript/ui";
import { stringResource as commonString } from "../../../resources/common/strings.ts";
import { stringResource } from "../../../resources/posts/strings.ts";
import { Card } from "../../shared/card.ts";
import { EmptyState, ErrorNotice, PostSkeletons } from "../../shared/states.ts";
import { Type } from "../../theme/theme.ts";
import { PostCard } from "../card/post-card.ts";
import { ComposerCard } from "../composer/composer-card.ts";
import type { PostOverlays } from "../store/post-overlays.ts";
import { PostOverlayHost } from "../viewer/post-overlay-host.ts";
import type { FeedViewModel } from "./feed-view-model.ts";
import { NewerPosts } from "./newer-posts.ts";

const STALE_AFTER_MS = 10 * 60_000;

/** Composer, posts, and dialogs of one feed. */
export const FeedList = (vm: FeedViewModel, overlays: PostOverlays, emptyTitle: string) => {
  DisposableEffect(vm, () => vm.refreshIfOlderThan(STALE_AFTER_MS));
  PostOverlayHost(overlays, () => Posts(vm, overlays, emptyTitle));
};

const Posts = (vm: FeedViewModel, overlays: PostOverlays, emptyTitle: string) => {
  const { composer } = vm.options;
  Column({ as: "section", modifier: Modifier.fillMaxWidth().css({ gap: "16px" }).semantics(stringResource("feed_label")).then(keepFocusInside()) }, () => {
    if (composer) ComposerCard(overlays.services, composer.groupSlug);
    NewerPosts(vm);
    InfiniteList({
      pager: vm.pager, gap: 16,
      loading: () => PostSkeletons(2), loadingMore: () => PostSkeletons(1),
      failed: (_, retry) => Card(() => ErrorNotice(retry)),
      empty: () => Card(() => EmptyState({ title: emptyTitle, icon: "comment" })),
      end: () => Text(stringResource("feed_end"), {
        as: "p", style: Type.small, color: Colors.muted, textAlign: "center", modifier: Modifier.padding({ horizontal: 8, top: 24, bottom: 8 }),
      }),
      labels: { loadMore: commonString("load_more") },
    }, (entry) => PostCard(entry, overlays));
  });
};
