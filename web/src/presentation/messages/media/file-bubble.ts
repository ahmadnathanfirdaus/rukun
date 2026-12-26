import { Alignment, Box, Column, Element, Icon, Modifier, rememberLocale } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import { formatBytes } from "compose-typescript/files";
import type { ChatMedia } from "../../../domain/messages/message-log.ts";
import { stringResource } from "../../../resources/messages/strings.ts";
import { Type } from "../../theme/theme.ts";
import { ChatIcons } from "../icons.ts";

const look = Modifier.width(264).css({ "max-width": "100%", display: "flex", "align-items": "center", gap: "10px", "text-decoration": "none" })
  .padding(10).borderRadius(18).background(Colors.surfaceVariant).color(Colors.onSurface);

/** Name and size of a document. A link to download it once the server has it. */
export const FileBubble = ({ media, isSent }: { media: ChatMedia; isSent: boolean }) => {
  const name = media.fileName ?? stringResource("attach_file");
  if (!isSent) return Element("div", { modifier: look }, () => FileSummary(media, name, false));
  Element("a", {
    modifier: look.focus((m) => m.css({ "outline-offset": "2px" })),
    attrs: { href: media.url, download: name, "aria-label": stringResource("download", name) },
  }, () => FileSummary(media, name, true));
};

const FileSummary = (media: ChatMedia, name: string, canDownload: boolean) => {
  const locale = rememberLocale();
  Box({ contentAlignment: Alignment.Center, modifier: Modifier.size(40).borderRadius("50%").background(Colors.surface).color(Colors.primary).css({ "flex-shrink": "0" }) },
    () => Icon(ChatIcons.file, { size: 22 }));
  Column({ as: "span", modifier: Modifier.weight(1) }, () => {
    Text(name, { style: Type.strong, maxLines: 2, modifier: Modifier.css({ "overflow-wrap": "anywhere" }) });
    if (media.sizeBytes) Text(formatBytes(media.sizeBytes, locale), { style: Type.small, color: Colors.muted });
  });
  if (canDownload) Icon(ChatIcons.download, { size: 20, modifier: Modifier.color(Colors.muted).css({ "flex-shrink": "0" }) });
};
