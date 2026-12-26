import { Alignment, Box, Column, Element, Image, Modifier, key, lazyComposable, mutableStateOf, remember } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import type { MediaItem } from "rukun-contract";
import { stringResource } from "../../../resources/communities/marketplace/strings.ts";
import { Icons } from "../../shared/icons.ts";
import { Type } from "../../theme/theme.ts";
import { IconAction, onTop } from "../icon-action.ts";
import { DialogMissing, OnceOpened, preloadOnIntent } from "../../shared/on-demand.ts";

const PhotoViewer = lazyComposable(() => import("./photo-viewer.ts").then((m) => m.PhotoViewer), { error: DialogMissing });

/** One large photo with small ones to choose from. The arrow keys work too, and the large one opens over the whole screen. */
export const PhotoGallery = (title: string, photos: MediaItem[]) => {
  const selected = remember(() => mutableStateOf(0));
  const isEnlarged = remember(() => mutableStateOf(false));
  // A photo can disappear in the preview of a new listing.
  const at = Math.min(selected.value, photos.length - 1);
  const show = (index: number) => { selected.value = (index + photos.length) % photos.length; };
  const nameOf = (index: number) => stringResource("listing_photo", photos[index].alt || title, index + 1, photos.length);
  const onKey = (e: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step || photos.length < 2) return;
    e.preventDefault();
    show(at + step);
  };

  Column({ modifier: Modifier.fillMaxWidth().attr("role", "group").semantics(stringResource("listing_photos")).on("keydown", onKey) }, () => {
    Box({ modifier: Modifier.fillMaxWidth().background(Colors.surfaceVariant).height("min(70dvh, 100vw)").heightIn({ max: 640 }).clip(), contentAlignment: Alignment.Center }, () => {
      if (!photos.length) return Text(stringResource("listing_photos_empty"), { style: Type.body, color: Colors.muted, textAlign: "center", modifier: Modifier.padding(16) });
      const photo = photos[at];
      const name = nameOf(at);
      key(photo.id, () => Element("button", {
        modifier: Modifier.css({ display: "block", border: "0", background: "none", padding: "0", cursor: "zoom-in", "min-height": "0", "outline-offset": "-4px" }).size("100%").then(preloadOnIntent(PhotoViewer)),
        attrs: { type: "button", "aria-label": stringResource("listing_photo_enlarge", name) },
        on: { click: () => { isEnlarged.value = true; } },
      }, () => Image({
        src: photo.url, contentDescription: "", width: photo.width, height: photo.height, contentScale: "contain", priority: true,
        modifier: Modifier.size("100%"),
      })));
      if (photos.length > 1) {
        IconAction({ label: stringResource("listing_photo_previous"), icon: Icons.chevronLeft, onClick: () => show(at - 1), modifier: onTop.align(Alignment.CenterStart).margin(12) });
        IconAction({ label: stringResource("listing_photo_next"), icon: Icons.chevronRight, onClick: () => show(at + 1), modifier: onTop.align(Alignment.CenterEnd).margin(12) });
      }
    });
    if (photos.length > 1) {
      Element("ul", { modifier: Modifier.fillMaxWidth().css({ display: "flex", gap: "8px", "overflow-x": "auto", padding: "10px" }) }, () => {
        for (const [index, photo] of photos.entries()) {
          key(photo.id, () => Element("li", { modifier: Modifier.css({ "flex-shrink": "0" }) }, () => {
            Element("button", {
              modifier: Modifier.css({ background: "none", padding: "2px", cursor: "pointer" }).borderRadius(8).border(2, index === at ? Colors.primary : "transparent"),
              attrs: { type: "button", "aria-label": nameOf(index), "aria-pressed": String(index === at) },
              on: { click: () => show(index) },
            }, () => Image({ src: photo.url, contentDescription: "", width: 60, height: 60, contentScale: "cover", modifier: Modifier.size(60).borderRadius(5) }));
          }));
        }
      });
    }
  });
  OnceOpened(isEnlarged.value, () => PhotoViewer({
    open: isEnlarged.value, photos, index: at, nameOf, onIndexChange: show, onDismiss: () => { isEnlarged.value = false; },
  }));
};
