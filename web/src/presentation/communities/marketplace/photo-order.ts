import { ReorderableGrid, rememberLocale, type ReorderLabels } from "compose-typescript";
import { getString, stringResource } from "../../../resources/communities/sell/strings.ts";
import type { ListingPhoto } from "./listing-photos.ts";
import type { NewListingViewModel } from "./new-listing-view-model.ts";
import { PhotoTile } from "./photo-tile.ts";

/** For people who move photos with the keyboard or a screen reader. */
const orderLabels = (locale: string): ReorderLabels<ListingPhoto> => ({
  instructions: getString(locale, "sell_order_help"),
  pickedUp: ({ file }, at, count) => getString(locale, "sell_order_picked", file.name, at, count),
  moved: ({ file }, at, count) => getString(locale, "sell_order_moved", file.name, at, count),
  dropped: ({ file }, at, count) => getString(locale, "sell_order_dropped", file.name, at, count),
  cancelled: ({ file }) => getString(locale, "sell_order_cancelled", file.name),
});

/** The photos of a new listing, each with a handle to drag it to another place. */
export const PhotoOrder = (vm: NewListingViewModel) => {
  const { photos } = vm;
  ReorderableGrid({
    label: stringResource("sell_photos"), columns: 3, gap: 8, dragFrom: "handle", items: photos.all, itemKey: (photo) => photo.key,
    labels: orderLabels(rememberLocale()), onMove: (from, to) => photos.move(from, to),
  }, (photo, place) => PhotoTile(vm, photo, place));
};
