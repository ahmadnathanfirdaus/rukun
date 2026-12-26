import { Alignment, Arrangement, Column, DisposableEffect, ErrorBoundary, Modifier, Row, keepFocusInside, type Content } from "compose-typescript";
import { Colors, InfiniteList, Text } from "compose-typescript/ui";
import { stringResource as commonString } from "../../../resources/common/strings.ts";
import { stringResource } from "../../../resources/posts/strings.ts";
import { ActionButton } from "../../shared/buttons.ts";
import { Card } from "../../shared/card.ts";
import { EmptyState, ErrorNotice, PostSkeletons } from "../../shared/states.ts";
import { Type } from "../../theme/theme.ts";
import { PostCard } from "../card/post-card.ts";
import { ComposerCard } from "../composer/composer-card.ts";
import type { PostEntry } from "../store/post-entry.ts";
import type { PostOverlays } from "../store/post-overlays.ts";
import { PostOverlayHost } from "../viewer/post-overlay-host.ts";
import type { FeedViewModel } from "./feed-view-model.ts";
import { NewerPosts } from "./newer-posts.ts";

/** Something else shows up before this post, once people have started to read. */
const BETWEEN_AT = 3;
const STALE_AFTER_MS = 10 * 60_000;

/** Composer, posts, and dialogs of one feed. `between` comes after the first few posts. */
export const FeedList = (vm: FeedViewModel, overlays: PostOverlays, emptyTitle: string, between?: Content) => {
  DisposableEffect(vm, () => vm.refreshIfOlderThan(STALE_AFTER_MS));
  PostOverlayHost(overlays, () => Posts(vm, overlays, emptyTitle, between));
};

const Posts = (vm: FeedViewModel, overlays: PostOverlays, emptyTitle: string, between?: Content) => {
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
    }, (entry) => {
      if (between && vm.pager.items[BETWEEN_AT] === entry) return Column({ modifier: Modifier.fillMaxWidth().css({ gap: "16px" }) }, () => {
        between();
        SafePost(entry, overlays);
      });
      SafePost(entry, overlays);
    });
  });
};

/** A post that cannot be shown is only a gap in the feed, not the end of it. */
const SafePost = (entry: PostEntry, overlays: PostOverlays) => {
  ErrorBoundary({ resetKeys: [entry], fallback: (_, retry) => BrokenPost(retry) }, () => PostCard(entry, overlays));
};
const BrokenPost = (retry: () => void) => {
  Card(() => Row({ modifier: Modifier.fillMaxWidth(), wrap: true, verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(12, Arrangement.SpaceBetween) }, () => {
    Text(stringResource("post_broken"), { style: Type.body, color: Colors.muted });
    ActionButton({ label: commonString("retry"), onClick: retry });
  }));
};
