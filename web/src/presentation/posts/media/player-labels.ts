import type { VideoPlayerLabels } from "compose-typescript/ui/video";
import { stringResource as commonString } from "../../../resources/common/strings.ts";
import { stringResource } from "../../../resources/posts/strings.ts";
import { stringResource as viewerString } from "../../../resources/posts/viewer/strings.ts";

export const rememberPlayerLabels = (): VideoPlayerLabels => {
  const broken = viewerString("video_broken");
  return {
    play: stringResource("video_play"), pause: viewerString("video_pause"), replay: viewerString("video_replay"), seek: viewerString("video_seek"),
    position: (position, duration) => viewerString("photo_position", position, duration),
    mute: viewerString("video_sound_off"), unmute: viewerString("video_sound_on"), volume: viewerString("video_volume"),
    speed: viewerString("video_speed"), captions: viewerString("video_captions"), captionsOff: viewerString("video_captions_off"),
    pictureInPicture: viewerString("video_pip"), exitPictureInPicture: viewerString("video_pip_exit"),
    fullscreen: viewerString("video_fullscreen"), exitFullscreen: viewerString("video_fullscreen_exit"),
    loading: commonString("loading"), live: viewerString("video_live"), retry: commonString("retry"),
    error: { network: commonString("load_failed"), decode: broken, unsupported: broken, unknown: broken },
  };
};
