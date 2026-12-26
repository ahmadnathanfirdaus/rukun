import { Arrangement, Column, Element, Grid, LaunchedEffect, Modifier, key, lazyComposable } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import { onPasteFiles, type PickedFiles } from "compose-typescript/files";
import { FileDropZone } from "compose-typescript/ui/files";
import { LISTING_LIMITS } from "../../../domain/communities/marketplace/listing.ts";
import { stringResource } from "../../../resources/communities/sell/strings.ts";
import { ActionButton } from "../../shared/buttons.ts";
import { Icons } from "../../shared/icons.ts";
import { PhotoQualityPicker } from "../../shared/photo-quality.ts";
import { ErrorNotice } from "../../shared/states.ts";
import { Type } from "../../theme/theme.ts";
import { fieldError } from "../field-error.ts";
import { rememberNotify } from "../notices.ts";
import type { NewListingViewModel } from "./new-listing-view-model.ts";
import { PhotoTile } from "./photo-tile.ts";

/** The same photos without handles, until the code for dragging is here. */
const PhotosInOrder = (vm: NewListingViewModel) => {
  Grid({ as: "ul", columns: 3, gap: 8 }, () => {
    vm.photos.all.forEach((photo, index) => key(photo.key, () => Element("li", {}, () => PhotoTile(vm, photo, { index }))));
  });
};
const PhotoOrder = lazyComposable(() => import("./photo-order.ts").then((m) => m.PhotoOrder), {
  placeholder: PhotosInOrder, error: (_, retry) => ErrorNotice(retry),
});

/** Photos can be chosen, dropped anywhere on the page, and pasted. */
export const PhotoPicker = (vm: NewListingViewModel) => {
  const notify = rememberNotify();
  const { photos } = vm;
  const { all, room } = photos;
  const error = fieldError(vm.form.errors.value, "mediaIds");
  const onPick = ({ files, rejected }: PickedFiles) => {
    vm.addPhotos(files);
    if (rejected.length) notify("sell_photos_refused");
  };
  // Early enough for the second photo, and too late to hold up the form.
  LaunchedEffect(true, () => PhotoOrder.preload());
  const limits = { accept: "image/*", maxFiles: room };
  const zone = {
    ...limits, multiple: true, wholePage: true, enabled: room > 0, onPick,
    label: stringResource("sell_photos_choose"), dropLabel: stringResource("sell_photos_drop"), refusedLabel: stringResource("sell_photos_only_pictures"),
  };

  Column({
    modifier: Modifier.fillMaxWidth().attr("role", "group").semantics(stringResource("sell_photos")).then(onPasteFiles(onPick, { ...limits, wholePage: true })),
    verticalArrangement: Arrangement.spacedBy(8),
  }, () => {
    if (!all.length) {
      FileDropZone(zone);
    } else {
      FileDropZone(zone, ({ open }) => {
        Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(8) }, () => {
          PhotoOrder(vm);
          ActionButton({ label: stringResource("sell_photos_add"), icon: Icons.photo, enabled: room > 0, onClick: open, modifier: Modifier.fillMaxWidth().heightIn({ min: 44 }) });
        });
      });
    }
    Text(error ?? stringResource("sell_photos_hint", LISTING_LIMITS.photos), {
      as: "p", style: Type.small, color: error ? Colors.error : Colors.muted, modifier: error ? Modifier.attr("role", "alert") : undefined,
    });
    if (all.length) PhotoQualityPicker({ files: all.map((photo) => photo.file), value: photos.quality, onValueChange: (quality) => photos.setQuality(quality) });
  });
};
