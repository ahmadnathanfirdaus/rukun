import { CompositionLocalProvider, DisposableEffect, compositionLocalOf, lazyComposable, remember, rememberLocale, type MutableState } from "compose-typescript";
import { getString as commonString } from "../../../resources/common/strings.ts";
import { stringResource } from "../../../resources/messages/strings.ts";
import { messages } from "../../shell/locals.ts";
import type { ChatThread } from "../chat-thread.ts";

const LocalGiveUp = compositionLocalOf<() => void>(() => () => {});
/** Closes what could not be shown, so the next click tries again. */
const MediaFailed = () => {
  const giveUp = LocalGiveUp.current;
  const locale = rememberLocale();
  DisposableEffect(true, () => {
    messages.show(commonString(locale, "load_failed"));
    giveUp();
  });
};
export const PictureViewer = lazyComposable(() => import("./picture-viewer.ts").then((m) => m.PictureViewer), { error: MediaFailed });
export const VideoDialog = lazyComposable(() => import("./video-dialog.ts").then((m) => m.VideoDialog), { error: MediaFailed });

export interface OpenedMediaProps {
  thread: ChatThread;
  /** Key of the message whose picture or video is open. */
  opened: MutableState<string | null>;
  nameOf: (senderId: number) => string;
}
/** Pictures and videos of a conversation over the whole screen. Downloaded with the first one. */
export const OpenedMedia = ({ thread, opened, nameOf }: OpenedMediaProps) => {
  /** Once shown, they stay for the animation of closing. */
  const used = remember(() => ({ picture: false, video: false }));
  const current = thread.log.value.find((m) => m.key === opened.value);
  const kind = current?.media?.kind;
  const close = () => { opened.value = null; };
  if (kind === "image") used.picture = true;
  if (kind === "video") used.video = true;
  const giveUp = () => {
    Object.assign(used, { picture: false, video: false });
    close();
  };
  CompositionLocalProvider([LocalGiveUp.provides(giveUp)], () => {
    if (used.picture) PictureViewer({ thread, opened, nameOf });
    if (!used.video) return;
    VideoDialog({ media: kind === "video" ? current!.media : null, onDismiss: close, label: stringResource("video_of", current ? nameOf(current.senderId) : "") });
  });
};
