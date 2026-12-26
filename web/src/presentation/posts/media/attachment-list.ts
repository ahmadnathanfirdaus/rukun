import { Alignment, Box, Column, Icon, Modifier, ReorderableColumn, Row, key, rememberLocale, type ReorderLabels } from "compose-typescript";
import { Colors, LinearProgressIndicator, Text } from "compose-typescript/ui";
import { FileThumbnail, UploadItem, UploadSummary } from "compose-typescript/ui/files";
import { PHOTO_LIMIT_BYTES, VIDEO_LIMIT_BYTES } from "../../../domain/posts/media.ts";
import { getString, stringResource } from "../../../resources/posts/dialogs/strings.ts";
import { RoundButton } from "../../shared/buttons.ts";
import { Icons } from "../../shared/icons.ts";
import { PhotoQualityPicker } from "../../shared/photo-quality.ts";
import { Type } from "../../theme/theme.ts";
import type { Attachment, MediaAttachments } from "./attachments.ts";
import type { MediaProblem } from "./prepare-media.ts";
import { rememberUploadLabels } from "./upload-labels.ts";

const AGAIN = ["M20 12a8 8 0 1 1-2.4-5.7", "M20 3.5V9h-5.5"];
const GRIP = "M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01";
const MB = 1024 * 1024;

const problemText = (problem: MediaProblem, name: string, limit: number): string => {
  if (problem === "count") return stringResource("media_problem_count", limit);
  if (problem === "size") return stringResource("media_problem_size", name, VIDEO_LIMIT_BYTES / MB);
  if (problem === "photo_size") return stringResource("media_problem_photo_size", PHOTO_LIMIT_BYTES / MB);
  return stringResource(`media_problem_${problem}`, name);
};

/** Chosen photos and videos in the order of the post, with how far they are, what went wrong, and the size photos are sent at. */
export const AttachmentList = (attachments: MediaAttachments) => {
  const { items } = attachments;
  Rejected(attachments);
  if (!items.length) return;
  const labels = rememberUploadLabels();
  const ready = items.filter((a) => a.mediaId !== null).length;
  Column({ modifier: Modifier.fillMaxWidth().css({ gap: "12px" }) }, () => {
    ReorderableColumn({
      label: stringResource("composer_photos"), items, itemKey: (a) => a.key, onMove: (from, to) => attachments.move(from, to),
      // The rest of a row is buttons, and on a phone it scrolls the dialog.
      dragFrom: "handle", enabled: items.length > 1, gap: 12, labels: rememberOrderLabels(),
    }, (attachment, { dragHandle }) => Row({ modifier: Modifier.fillMaxWidth().background(Colors.surface).borderRadius(8), verticalAlignment: Alignment.CenterVertically }, () => {
      if (items.length > 1) {
        Box({ modifier: dragHandle(stringResource("media_move", attachment.file.name)).color(Colors.muted).margin({ left: -8 }), contentAlignment: Alignment.Center }, () => Icon(GRIP, { size: 22, strokeWidth: 3 }));
      }
      Column({ modifier: Modifier.weight(1) }, () => AttachmentRow(attachment, attachments));
    }));
    if (items.length > 1) {
      const { manager } = attachments;
      if (manager && ready < items.length) {
        UploadSummary({
          manager, label: stringResource("composer_photos"),
          text: ({ secondsLeft }) => [stringResource("photo_progress", ready, items.length), secondsLeft === null ? null : labels.remaining?.(secondsLeft)].filter(Boolean).join(" · "),
        });
      } else Text(stringResource("photo_progress", ready, items.length), { style: Type.small, color: Colors.muted, modifier: Modifier.attr("role", "status") });
    }
    const photos = items.filter((a) => !a.isVideo).map((a) => a.file);
    if (photos.length) {
      PhotoQualityPicker({ files: photos, value: attachments.quality.value, onValueChange: (quality) => attachments.chooseQuality(quality) });
    }
  });
};

/** Read aloud while a photo is moved, which is not while composing. */
const rememberOrderLabels = (): ReorderLabels<Attachment> => {
  const locale = rememberLocale();
  return {
    instructions: stringResource("media_move_help"),
    pickedUp: ({ file }, position, count) => getString(locale, "media_move_start", file.name, position, count),
    moved: (_, position, count) => getString(locale, "media_moved", position, count),
    dropped: ({ file }, position, count) => getString(locale, "media_move_end", file.name, position, count),
    cancelled: ({ file }) => getString(locale, "media_move_cancelled", file.name),
  };
};

const Rejected = (attachments: MediaAttachments) => {
  const rejected = attachments.rejected.value;
  if (!rejected.length) return;
  // Ten files too many are still one problem.
  const texts = new Set(rejected.map(({ name, reason }) => problemText(reason, name, attachments.limit)));
  Column({ modifier: Modifier.fillMaxWidth().css({ gap: "4px" }).attr("role", "alert") }, () => {
    for (const text of texts) key(text, () => Text(text, { as: "p", style: Type.body, color: Colors.error, modifier: Modifier.css({ "overflow-wrap": "anywhere" }) }));
  });
};

const AttachmentRow = (attachment: Attachment, attachments: MediaAttachments) => {
  const labels = rememberUploadLabels();
  const { upload } = attachment;
  if (upload) {
    UploadItem({ upload, labels, thumbnail: () => Picture(attachment), onRemove: () => attachments.remove(attachment) });
    return;
  }
  const { problem, file } = attachment;
  Row({ modifier: Modifier.fillMaxWidth().css({ gap: "12px" }), verticalAlignment: Alignment.CenterVertically }, () => {
    Picture(attachment);
    Column({ modifier: Modifier.weight(1).css({ gap: "4px" }) }, () => {
      Text(file.name, { style: Type.strong, maxLines: 1 });
      if (problem) {
        Text(problemText(problem, file.name, attachments.limit), { as: "p", style: Type.small, color: Colors.error, modifier: Modifier.attr("role", "alert") });
      } else {
        Text(stringResource("media_preparing"), { style: Type.small, color: Colors.muted });
        LinearProgressIndicator({ label: stringResource("media_preparing_named", file.name) });
      }
    });
    if (problem === "unreadable") {
      RoundButton({ label: labels.retry(file.name), icon: AGAIN, size: 36, onClick: () => attachments.retry(attachment) });
    }
    RoundButton({ label: labels.remove(file.name), icon: Icons.close, size: 36, onClick: () => attachments.remove(attachment) });
  });
};

const Picture = (attachment: Attachment) => {
  FileThumbnail({ file: attachment.picture ?? attachment.file, size: 56 });
};
