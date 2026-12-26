import { Alignment, Box, Element, Icon, Image, Modifier, type Content, type ModifierChain } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import { formatMediaTime } from "compose-typescript/audio";
import type { ChatMedia } from "../../../domain/messages/message-log.ts";
import { stringResource } from "../../../resources/messages/strings.ts";
import { Type } from "../../theme/theme.ts";
import { whenNear } from "../../notifications/when-near.ts";
import { ChatIcons } from "../icons.ts";
import { PictureViewer, VideoDialog } from "./opened-media.ts";

const ROUND = 18;
/** A fixed shape, so nothing moves when the picture arrives. */
const frame = Modifier.width("min(220px, 60vw)").css({ "max-width": "100%" }).aspectRatio(4 / 3).borderRadius(ROUND);

interface PreviewProps {
  media: ChatMedia;
  senderName: string;
  onOpen: () => void;
}
const button = Modifier.css({ display: "block", border: "0", padding: "0", background: "none", cursor: "pointer", "max-width": "100%" }).borderRadius(ROUND);
const pictureButton = button.then(whenNear(PictureViewer.preload)), videoButton = button.then(whenNear(VideoDialog.preload));
const PreviewButton = (modifier: ModifierChain, label: string, onOpen: () => void, content: Content) => {
  Element("button", {
    modifier,
    attrs: { type: "button", "aria-label": label, "aria-haspopup": "dialog" }, on: { click: onOpen },
  }, content);
};

/** Opens the viewer with all pictures of the conversation. */
export const PictureBubble = ({ media, senderName, onOpen }: PreviewProps) => {
  PreviewButton(pictureButton, stringResource("photo_of", senderName), onOpen, () => {
    Image({ src: media.url, contentDescription: "", contentScale: "cover", modifier: frame.background(Colors.surfaceVariant) });
  });
};

/** Still picture of a video. The file itself is only loaded in the player. */
export const VideoBubble = ({ media, senderName, onOpen }: PreviewProps) => {
  PreviewButton(videoButton, stringResource("play_video", senderName), onOpen, () => {
    Box({ contentAlignment: Alignment.Center, modifier: frame.position("relative").css({ overflow: "hidden", background: "#16181b", color: "#fff" }) }, () => {
      if (media.posterUrl) Image({ src: media.posterUrl, contentDescription: "", contentScale: "cover", modifier: Modifier.fillMaxSize() });
      Box({ contentAlignment: Alignment.Center, modifier: Modifier.size(48).borderRadius("50%").background("rgb(0 0 0 / 0.6)") },
        () => Icon(ChatIcons.play, { size: 26 }));
      if (media.durationMs) {
        Text(formatMediaTime(media.durationMs), {
          style: Type.small, modifier: Modifier.position("absolute", { right: 8, bottom: 8 }).padding({ horizontal: 6, vertical: 1 }).borderRadius(6)
            .background("rgb(0 0 0 / 0.6)").css({ "font-variant-numeric": "tabular-nums" }),
        });
      }
    });
  });
};
