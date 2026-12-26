import { Alignment, Box, Column, DisposableEffect, HorizontalPager, Modifier, rememberPagerState } from "compose-typescript";
import { PagerIndicator } from "compose-typescript/ui";
import { stringResource } from "../../../resources/posts/strings.ts";
import { DOTS_HEIGHT, pagerRatio } from "./media-grid.ts";
import { MediaTile, type PostMedia } from "./media-tile.ts";

/** Several photos on a phone: one at a time, to swipe through, with a dot for each. */
export const PhotoPager = (shown: PostMedia) => {
  const { media, overlays, origin } = shown;
  const pager = rememberPagerState({ pageCount: media.length });
  // Somebody who went on to another photo in the viewer comes back to that one.
  const overlay = overlays.current.value;
  const inViewer = overlay?.kind === "media" && overlay.origin === origin ? overlay.index : null;
  DisposableEffect(inViewer, () => { if (inViewer !== null) pager.scrollToPage(inViewer); });

  const nameOf = (page: number) => stringResource("photo_page", page + 1, media.length);
  Column({ modifier: Modifier.fillMaxWidth(), horizontalAlignment: Alignment.CenterHorizontally }, () => {
    HorizontalPager({
      state: pager, label: stringResource("photo_pages"), pageLabel: nameOf, pageKey: (page) => media[page]!.id,
      modifier: Modifier.fillMaxWidth().aspectRatio(pagerRatio(media)),
    }, (page) => MediaTile(shown, page, { modifier: Modifier.fillMaxSize() }));
    Box({ modifier: Modifier.heightIn({ min: DOTS_HEIGHT }), contentAlignment: Alignment.Center }, () => PagerIndicator({ state: pager, label: (page) => nameOf(page) }));
  });
};
