import { Alignment, Arrangement, Box, Column, Modifier, Row, Spacer, lazyComposable, rememberLocale } from "compose-typescript";
import { Button, Colors, Text } from "compose-typescript/ui";
import type { ChatMessage } from "../../domain/messages/message-log.ts";
import type { Receipt, ThreadRow } from "../../domain/messages/thread-rows.ts";
import { stringResource } from "../../resources/messages/strings.ts";
import { HiddenText } from "../shared/hidden-text.ts";
import { PartFailed } from "../notifications/part-failed.ts";
import { Avatar } from "../shared/avatar.ts";
import { formatDateTime } from "../shared/time.ts";
import { Type } from "../theme/theme.ts";
import { TransferStatus } from "./attachments/transfer-status.ts";
import type { ChatThread } from "./chat-thread.ts";
import { FileBubble } from "./media/file-bubble.ts";
import { PictureBubble, VideoBubble } from "./media/picture-bubble.ts";
import { MessageMenuButton, menuOf, revealsActions } from "./message-actions.ts";
import type { VoiceQueue } from "./voice/voice-queue.ts";

/** As large as the player that takes its place. */
const VoicePlaceholder = () => {
  Box({ modifier: Modifier.width(264).height(58).css({ "max-width": "100%" }).borderRadius(18).background(Colors.surfaceVariant) });
};
const VoiceBubble = lazyComposable(() => import("./voice/voice-bubble.ts").then((m) => m.VoiceBubble), { placeholder: VoicePlaceholder, error: PartFailed });

const AVATAR = 28;
const ROUND = 18, TIGHT = 5;
/** One to three emoji and nothing else are shown large, without a bubble. */
const ONLY_EMOJI = /^(?:\p{Extended_Pictographic}[\p{Emoji_Modifier}\u{FE0F}]*(?:\u{200D}\p{Extended_Pictographic}[\p{Emoji_Modifier}\u{FE0F}]*)*\s*){1,3}$/u;

/** Only plain values and stable objects, so a row is skipped unless its own message changed. */
export interface MessageRowProps extends ThreadRow {
  thread: ChatThread;
  senderName: string;
  senderAvatar: string;
  /** Several people take part, so names stand above the bubbles. */
  isGroup: boolean;
  voices: VoiceQueue;
  /** Opens the picture or video of this message. */
  onOpen: (key: string) => void;
}
export const MessageRow = (p: MessageRowProps) => {
  const { message, isMine } = p;
  const locale = rememberLocale();
  const transfer = message.state === "sending" ? p.thread.transferOf(message.key) : undefined;
  const hasMenu = !ONLY_EMOJI.test(message.text) && (Boolean(message.text) || (message.media !== null && message.state === "sent"));
  const menu = () => { if (hasMenu) MessageMenuButton({ thread: p.thread, message, isLast: p.isLast }); };
  Row({
    modifier: Modifier.position("relative").fillMaxWidth().then(revealsActions).then(hasMenu ? menuOf(message) : undefined), verticalAlignment: Alignment.Bottom,
    horizontalArrangement: Arrangement.spacedBy(8, isMine ? Arrangement.End : Arrangement.Start),
  }, () => {
    if (!isMine) {
      if (p.isLast) Avatar({ name: p.senderName, avatarUrl: p.senderAvatar, isOnline: false }, { size: AVATAR });
      else Spacer({ modifier: Modifier.width(AVATAR) });
    }
    if (isMine) menu();
    Column({
      modifier: Modifier.widthIn({ max: "75%" }).css({ "min-width": "0" }).attr("title", formatDateTime(message.createdAt, locale)),
      horizontalAlignment: isMine ? Alignment.End : Alignment.Start, verticalArrangement: Arrangement.spacedBy(2),
    }, () => {
      // In a group the name is a line of its own.
      if (p.isFirst && (isMine || !p.isGroup)) HiddenText(`${isMine ? stringResource("you") : p.senderName}:`);
      if (message.media) MediaBubble(p);
      if (transfer) TransferStatus({ transfer, onCancel: () => p.thread.discard(message.key) });
      if (message.text) Bubble(p);
    });
    if (!isMine) menu();
  });
  // A file on its way already says more than "sending".
  if (p.receipt && !transfer) MessageReceipt({ thread: p.thread, message, receipt: p.receipt });
  // Room below instead of above: what comes next is known, while an older page can still change what came before.
  Spacer({ modifier: Modifier.height(p.isLast ? 8 : 2) });
};

const Bubble = ({ message, isMine, isFirst, isLast }: MessageRowProps) => {
  if (ONLY_EMOJI.test(message.text)) return Text(message.text, { fontSize: "2.25rem", modifier: Modifier.css({ "line-height": "1.2" }) });
  // Corners between bubbles of one group are tighter, on the side of the sender.
  const [top, bottom] = [isFirst ? ROUND : TIGHT, isLast ? ROUND : TIGHT];
  Text(message.text, {
    style: Type.body,
    modifier: Modifier.attr("dir", "auto").padding({ horizontal: 12, vertical: 8 })
      .css({ "white-space": "pre-wrap", "border-radius": isMine ? `${ROUND}px ${top}px ${bottom}px ${ROUND}px` : `${top}px ${ROUND}px ${ROUND}px ${bottom}px` })
      .background(isMine ? Colors.primary : Colors.surfaceVariant).color(isMine ? Colors.onPrimary : Colors.onSurface)
      .alpha(message.state === "sent" ? 1 : 0.65).transition("opacity 150ms ease"),
  });
};

const MediaBubble = (p: MessageRowProps) => {
  const { message, isMine, onOpen } = p;
  const media = message.media!;
  const senderName = isMine ? stringResource("you") : p.senderName;
  const open = () => onOpen(message.key);
  switch (media.kind) {
    case "image": return PictureBubble({ media, senderName, onOpen: open });
    case "video": return VideoBubble({ media, senderName, onOpen: open });
    case "audio": return VoiceBubble({ messageKey: message.key, media, isMine, senderName, queue: p.voices });
    case "file": return FileBubble({ media, isSent: message.id !== null });
  }
};

const MessageReceipt = ({ thread, message, receipt }: { thread: ChatThread; message: ChatMessage; receipt: Receipt }) => {
  Row({
    modifier: Modifier.fillMaxWidth().padding({ top: 2 }), verticalAlignment: Alignment.CenterVertically,
    horizontalArrangement: Arrangement.spacedBy(4, Arrangement.End), wrap: true,
  }, () => {
    const failed = receipt === "failed";
    const problem = failed ? thread.transferOf(message.key)?.problem : null;
    Text(stringResource(problem ? `problem_${problem}` : `receipt_${receipt}`), { style: Type.small, color: failed ? Colors.error : Colors.muted });
    if (!failed) return;
    if (!problem) SmallAction(stringResource("resend"), () => thread.resend(message.key));
    SmallAction(stringResource("discard"), () => thread.discard(message.key));
  });
};
const SmallAction = (label: string, onClick: () => void) => {
  Button({ variant: "text", onClick, modifier: Modifier.heightIn({ min: 32 }).padding({ horizontal: 6, vertical: 2 }).css({ "font-size": "0.8125rem" }) }, () => Text(label));
};
