import { Arrangement, DisposableEffect, LazyRow, Modifier, mutableStateOf, remember } from "compose-typescript";
import { Skeleton } from "compose-typescript/ui";
import type { StoryTray } from "rukun-contract";
import { stringResource } from "../../../resources/posts/strings.ts";
import { Card } from "../../shared/card.ts";
import { ErrorNotice } from "../../shared/states.ts";
import { rememberMe } from "../../shell/locals.ts";
import { StoryComposer, StoryViewer } from "../parts.ts";
import type { CreateUploads } from "../store/post-overlays.ts";
import { StoriesViewModel } from "./stories-view-model.ts";
import { CreateStoryCard, StoryCard, TILE_HEIGHT, TILE_WIDTH } from "./story-card.ts";

/** Row of stories on the home page, with the viewer and the dialog for new ones. */
export const StorySection = (vm: StoriesViewModel, createUploads: CreateUploads) => {
  const me = rememberMe();
  /** The list as it was when the viewer opened, and whose stories come first. */
  const viewing = remember(() => mutableStateOf<{ trays: StoryTray[]; authorId: number } | null>(null));
  const isCreating = remember(() => mutableStateOf(false));
  const state = vm.trays.value;
  DisposableEffect(vm, () => vm.load());

  if (state.status === "error") Card(() => ErrorNotice(() => vm.load()));
  else {
    LazyRow({
      horizontalArrangement: Arrangement.spacedBy(8), contentPadding: 2, estimatedItemSize: TILE_WIDTH, initialItemCount: 8,
      modifier: Modifier.fillMaxWidth().css({ "scroll-snap-type": "x proximity" }).attr("data-story-tray", "").semantics(stringResource("story_label")),
    }, ({ item, items }) => {
      item({ key: "new" }, () => CreateStoryCard(me, () => { isCreating.value = true; }));
      if (state.status === "loading") return items(4, () => Skeleton({ width: TILE_WIDTH, height: TILE_HEIGHT }));
      items(state.data, { key: (tray) => tray.author.id }, (tray) => StoryCard(tray, () => { viewing.value = { trays: state.data, authorId: tray.author.id }; }));
    });
  }
  StoryViewer({ open: viewing.value !== null, viewing: viewing.value, stories: vm, onClose: () => { viewing.value = null; } });
  StoryComposer({ open: isCreating.value, createUploads, create: (story) => vm.create(story, me), onClose: () => { isCreating.value = false; } });
};
