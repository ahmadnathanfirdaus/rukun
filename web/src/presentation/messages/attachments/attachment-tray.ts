import { Alignment, Arrangement, Box, Column, Element, Icon, Image, Modifier, Row, key, mutableStateOf, remember, rememberLocale } from "compose-typescript";
import { Button, Colors, Popup, Text } from "compose-typescript/ui";
import { formatBytes, type PickProblem } from "compose-typescript/files";
import { MAX_ATTACHMENTS, MAX_BYTES } from "../../../domain/messages/attachment-rules.ts";
import { stringResource as commonString } from "../../../resources/common/strings.ts";
import { stringResource } from "../../../resources/messages/strings.ts";
import { RoundButton } from "../../shared/buttons.ts";
import { Icons } from "../../shared/icons.ts";
import { PhotoQualityPicker } from "../../shared/photo-quality.ts";
import { Type } from "../../theme/theme.ts";
import { ChatIcons } from "../icons.ts";
import type { AttachmentDrafts, RejectedAttachment } from "./attachment-drafts.ts";
import type { ChatAttachment } from "./chat-attachment.ts";

const TILE = 72;
const plain = Modifier.background("transparent").color(Colors.muted);

/** What will be sent with the next message, and what could not be added. */
export const AttachmentTray = ({ drafts }: { drafts: AttachmentDrafts }) => {
  const items = drafts.items.value;
  const pictures = items.filter((a) => a.kind === "image");
  Rejections(drafts);
  if (!items.length) return;
  Column({ modifier: Modifier.fillMaxWidth().padding({ top: 8 }).css({ "flex-shrink": "0" }), verticalArrangement: Arrangement.spacedBy(4) }, () => {
    Element("ul", {
      // Room at the top for the buttons on the corners, which a scrolling box would cut off.
      modifier: Modifier.fillMaxWidth().css({ display: "flex", gap: "14px", "overflow-x": "auto", "scrollbar-width": "thin" }).padding({ horizontal: 12, top: 8, bottom: 4 }),
      attrs: { "aria-label": stringResource("attached") },
    }, () => {
      for (const attachment of items) key(attachment.id, () => Tile({ attachment, onRemove: () => drafts.remove(attachment) }));
    });
    if (pictures.length) QualityMenu({ drafts, files: pictures.map((a) => a.file) });
  });
};

const Tile = ({ attachment, onRemove }: { attachment: ChatAttachment; onRemove: () => void }) => {
  const { kind, file } = attachment;
  const picture = kind === "image" ? attachment.url : attachment.media.posterUrl;
  Element("li", { modifier: Modifier.position("relative").css({ "flex-shrink": "0" }) }, () => {
    if (picture) {
      Image({ src: picture, contentDescription: file.name, contentScale: "cover", modifier: Modifier.size(TILE).borderRadius(10).background(Colors.surfaceVariant) });
      if (kind === "video") {
        Box({
          contentAlignment: Alignment.Center,
          modifier: Modifier.position("absolute", { left: 22, top: 22 }).size(28).borderRadius("50%").background("rgb(0 0 0 / 0.6)").color("#fff").css({ "pointer-events": "none" }),
        }, () => Icon(ChatIcons.play, { size: 16 }));
      }
    } else NamedTile(attachment);
    RoundButton({
      label: stringResource("detach", file.name), icon: Icons.close, size: 26, onClick: onRemove,
      modifier: Modifier.position("absolute", { top: -8, right: -8 }).border(1, Colors.outline),
    });
  });
};
const NamedTile = ({ kind, file }: ChatAttachment) => {
  const locale = rememberLocale();
  Row({
    modifier: Modifier.width(180).height(TILE).padding(10).borderRadius(10).background(Colors.surfaceVariant),
    verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(8),
  }, () => {
    Icon(kind === "video" ? ChatIcons.video : kind === "audio" ? ChatIcons.soundOn : ChatIcons.file, { size: 24, modifier: Modifier.color(Colors.muted).css({ "flex-shrink": "0" }) });
    Column({ modifier: Modifier.weight(1) }, () => {
      Text(file.name, { style: Type.small, fontWeight: 600, maxLines: 2, modifier: Modifier.css({ "overflow-wrap": "anywhere" }) });
      Text(formatBytes(file.size, locale), { style: Type.small, color: Colors.muted });
    });
  });
};

/** A small button that opens the choices, each with the size it would have. */
const QualityMenu = ({ drafts, files }: { drafts: AttachmentDrafts; files: File[] }) => {
  const expanded = remember(() => mutableStateOf(false));
  const quality = drafts.quality.value;
  Box({ modifier: Modifier.position("relative").padding({ horizontal: 8 }).css({ "justify-self": "start" }) }, () => {
    Button({
      variant: "text", onClick: () => { expanded.value = !expanded.value; },
      modifier: Modifier.heightIn({ min: 32 }).padding({ horizontal: 8, vertical: 4 }).css({ "font-size": "0.8125rem" })
        .attr("aria-haspopup", "dialog").attr("aria-expanded", String(expanded.value)),
    }, () => {
      Text(stringResource("quality", commonString(`quality_${quality}`)));
      Icon(Icons.chevronDown, { size: 16 });
    });
    Popup({
      expanded: expanded.value, onDismissRequest: () => { expanded.value = false; }, label: commonString("photo_quality"), side: "top", align: "start",
      modifier: Modifier.width("min(300px, calc(100vw - 16px))"),
    }, () => PhotoQualityPicker({ files, value: quality, onValueChange: (value) => drafts.chooseQuality(value) }));
  });
};

const rememberReason = ({ name, reason, kind }: RejectedAttachment): string => {
  const locale = rememberLocale();
  const texts: Record<PickProblem, () => string> = {
    type: () => stringResource("reject_type", name),
    size: () => stringResource("reject_size", name, formatBytes(MAX_BYTES[kind], locale)),
    count: () => stringResource("reject_count", name, MAX_ATTACHMENTS),
    folder: () => stringResource("reject_folder", name),
  };
  return texts[reason]();
};

const Rejections = (drafts: AttachmentDrafts) => {
  const rejected = drafts.rejected.value;
  if (!rejected.length) return;
  Row({
    modifier: Modifier.fillMaxWidth().padding({ left: 16, right: 8, top: 8 }).css({ "flex-shrink": "0" }).attr("role", "alert"),
    horizontalArrangement: Arrangement.spacedBy(8), verticalAlignment: Alignment.CenterVertically,
  }, () => {
    Column({ modifier: Modifier.weight(1).heightIn({ max: 96 }).verticalScroll(), verticalArrangement: Arrangement.spacedBy(2) }, () => {
      rejected.forEach((r, i) => key(i, () => Text(rememberReason(r), { as: "p", style: Type.small, color: Colors.error, modifier: Modifier.css({ "overflow-wrap": "anywhere" }) })));
    });
    RoundButton({ size: 32, label: commonString("close"), icon: Icons.close, onClick: () => drafts.dismissRejected(), modifier: plain });
  });
};
