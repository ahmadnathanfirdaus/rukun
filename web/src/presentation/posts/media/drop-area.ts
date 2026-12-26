import { Alignment, Box, Modifier } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import { onPasteFiles } from "compose-typescript/files";
import { FileDropZone } from "compose-typescript/ui/files";
import { MEDIA_CHOICE } from "../../../domain/posts/media.ts";
import { stringResource } from "../../../resources/posts/dialogs/strings.ts";
import { Type } from "../../theme/theme.ts";
import type { MediaAttachments } from "./attachments.ts";

/** The inside of a dialog that takes photos and videos: dropped anywhere on it, pasted, or chosen with `choose`. */
export const MediaDropArea = (attachments: MediaAttachments, content: (choose: () => void) => void) => {
  FileDropZone({
    ...MEDIA_CHOICE, multiple: attachments.limit > 1, label: stringResource("media_drop"), onPick: (picked) => attachments.add(picked),
    modifier: Modifier.position("relative").padding(16).then(onPasteFiles((picked) => attachments.add(picked), { ...MEDIA_CHOICE, wholePage: true })),
  }, (zone) => {
    content(zone.open);
    if (zone.dropState !== "idle") DropHint(zone.dropState === "refused");
  });
};

const DropHint = (isRefused: boolean) => {
  Box({
    modifier: Modifier.position("absolute", { top: 6, right: 6, bottom: 6, left: 6 }).zIndex(20).borderRadius(10).padding(24)
      .border(2, isRefused ? Colors.error : Colors.primary, "dashed").background(`color-mix(in oklab, ${Colors.surface} 90%, transparent)`)
      .css({ "pointer-events": "none" }),
    contentAlignment: Alignment.Center,
  }, () => Text(stringResource(isRefused ? "media_drop_refused" : "media_drop"), { style: Type.title, textAlign: "center" }));
};
