import { Alignment, Arrangement, Column, Modifier, Row, rememberLocale } from "compose-typescript";
import { Colors, LinearProgressIndicator, Text } from "compose-typescript/ui";
import { formatBytes } from "compose-typescript/files";
import { stringResource as commonString } from "../../../resources/common/strings.ts";
import { stringResource } from "../../../resources/messages/strings.ts";
import { RoundButton } from "../../shared/buttons.ts";
import { Icons } from "../../shared/icons.ts";
import { Type } from "../../theme/theme.ts";
import { ChatIcons } from "../icons.ts";
import type { AttachmentTransfer } from "./attachment-transfer.ts";

/** How far a file is, with buttons to pause and to stop. On its own, so progress does not draw the message again. */
export const TransferStatus = ({ transfer, onCancel }: { transfer: AttachmentTransfer; onCancel: () => void }) => {
  const { upload, attachment } = transfer;
  const isPaused = upload?.status === "paused";
  // Everything is sent, and now the server is busy with it for an unknown time.
  const isFinishing = upload !== null && upload.progress >= 1;
  Row({
    modifier: Modifier.width(264).css({ "max-width": "100%" }).attr("aria-live", "off"), verticalAlignment: Alignment.CenterVertically,
    horizontalArrangement: Arrangement.spacedBy(4),
  }, () => {
    Column({ modifier: Modifier.weight(1), verticalArrangement: Arrangement.spacedBy(4) }, () => {
      LinearProgressIndicator({
        label: stringResource("transfer_of", attachment.file.name), progress: isFinishing || !upload ? undefined : upload.progress,
        modifier: Modifier.height(4),
      });
      Text(rememberStatusText(transfer), { style: Type.small, color: Colors.muted, maxLines: 1, modifier: Modifier.css({ "font-variant-numeric": "tabular-nums" }) });
    });
    if (upload && !isFinishing) {
      RoundButton({
        size: 32, icon: isPaused ? ChatIcons.play : ChatIcons.pause, label: commonString(isPaused ? "upload_resume" : "upload_pause"),
        onClick: () => (isPaused ? upload.resume() : upload.pause()),
      });
    }
    RoundButton({ size: 32, icon: Icons.close, label: commonString("upload_cancel"), onClick: onCancel });
  });
};

const rememberStatusText = ({ upload }: AttachmentTransfer): string => {
  const locale = rememberLocale();
  if (!upload) return stringResource("transfer_preparing");
  if (upload.status === "paused") return commonString("upload_paused");
  if (upload.status === "waiting") return commonString("upload_waiting");
  return stringResource("transfer_progress", formatBytes(upload.sentBytes, locale), formatBytes(upload.file.size, locale));
};
