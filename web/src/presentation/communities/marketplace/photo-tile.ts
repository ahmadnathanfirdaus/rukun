import { Alignment, Arrangement, Box, Column, Icon, Image, Modifier, type ReorderableItemScope } from "compose-typescript";
import { Colors, LinearProgressIndicator, Text } from "compose-typescript/ui";
import { rememberObjectUrl } from "compose-typescript/files";
import { stringResource as commonString } from "../../../resources/common/strings.ts";
import { stringResource } from "../../../resources/communities/sell/strings.ts";
import { Icons } from "../../shared/icons.ts";
import { Type } from "../../theme/theme.ts";
import { IconAction, onTop } from "../icon-action.ts";
import { statusOf, type ListingPhoto, type PhotoStatus } from "./listing-photos.ts";
import type { NewListingViewModel } from "./new-listing-view-model.ts";

const PAUSE = ["M9 6v12", "M15 6v12"];
const RESUME = "M8 5l11 7-11 7z";
const RETRY = ["M20 11a8 8 0 1 0-2.3 6.7", "M20 5v6h-6"];
const GRIP = ["M9 6h.01", "M15 6h.01", "M9 12h.01", "M15 12h.01", "M9 18h.01", "M15 18h.01"];
const SMALL = 28;
const grip = Modifier.size(SMALL).borderRadius("50%").background(Colors.secondaryContainer).color(Colors.onSecondaryContainer);
const fill = Modifier.position("absolute", { top: 0, right: 0, bottom: 0, left: 0 }).size("100%");
const label = Modifier.padding({ horizontal: 6, vertical: 2 }).borderRadius(4).background(Colors.secondary).color(Colors.onSecondary);

type PhotoPlace = Pick<ReorderableItemScope, "index"> & Partial<Pick<ReorderableItemScope, "dragHandle">>;

/** One photo of the new listing, with its place in the order and how far its upload is. */
export const PhotoTile = (vm: NewListingViewModel, photo: ListingPhoto, place: PhotoPlace) => {
  const { file, upload } = photo;
  const status = statusOf(photo);
  const media = upload?.result;
  // From this device until the server has it. A type this browser cannot show leaves the tile gray.
  const preview = rememberObjectUrl(media ? null : file);
  const src = media?.url ?? preview;
  Box({ modifier: Modifier.fillMaxWidth().position("relative").css({ "aspect-ratio": "1" }).background(Colors.surfaceVariant).borderRadius(8).clip(), contentAlignment: Alignment.Center }, () => {
    if (src) Image({ src, contentDescription: media ? file.name : "", width: 120, height: 120, contentScale: "cover", modifier: fill.alpha(media ? 1 : 0.5) });
    if (place.index === 0) Text(stringResource("sell_photo_cover"), { style: Type.small, modifier: label.align(Alignment.TopStart).margin(4).zIndex(1) });
    UploadState(vm, photo, status);
    IconAction({
      label: stringResource("sell_photo_remove", file.name), icon: Icons.close, size: SMALL, onClick: () => vm.removePhoto(photo),
      modifier: onTop.align(Alignment.TopEnd).margin(4).zIndex(1),
    });
    if (place.dragHandle && vm.photos.all.length > 1) Handle(photo, place.dragHandle);
  });
};

/** Large enough for a finger, with a smaller mark in the corner. */
const Handle = (photo: ListingPhoto, dragHandle: ReorderableItemScope["dragHandle"]) => {
  Box({ modifier: dragHandle(stringResource("sell_photo_move", photo.file.name)).then(onTop).align(Alignment.BottomEnd).zIndex(1), contentAlignment: Alignment.Center }, () => {
    Box({ modifier: grip, contentAlignment: Alignment.Center }, () => Icon(GRIP, { size: 18, strokeWidth: 3 }));
  });
};

const UploadState = (vm: NewListingViewModel, photo: ListingPhoto, status: PhotoStatus) => {
  if (status === "done") return;
  const { file, upload } = photo;
  const isStuck = status === "failed" || status === "cancelled" || status === "unreadable";
  Column({ modifier: Modifier.fillMaxWidth().padding({ horizontal: 8 }).zIndex(1), horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.spacedBy(4) }, () => {
    if (isStuck) {
      Text(stringResource(status === "unreadable" ? "sell_photo_unreadable" : "sell_photo_failed"), { style: Type.small, color: Colors.error, textAlign: "center", modifier: Modifier.attr("role", "status") });
      IconAction({ label: stringResource("sell_photo_retry", file.name), icon: RETRY, size: 32, onClick: () => vm.retryPhoto(photo) });
      return;
    }
    if (status === "paused") {
      IconAction({ label: stringResource("sell_photo_resume", file.name), icon: RESUME, size: 32, onClick: () => vm.resumePhoto(photo) });
      Text(commonString("upload_paused"), { style: Type.small });
    } else if (upload) {
      IconAction({ label: stringResource("sell_photo_pause", file.name), icon: PAUSE, size: 32, onClick: () => upload.pause() });
      if (status === "waiting") Text(commonString("upload_waiting"), { style: Type.small });
    }
    LinearProgressIndicator({ label: stringResource("sell_photo_uploading", file.name), progress: status === "preparing" ? undefined : upload?.progress });
  });
};
