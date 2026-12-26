import { rememberLocale } from "compose-typescript";
import type { AudioPlayerLabels } from "compose-typescript/ui/audio";
import type { VideoPlayerLabels } from "compose-typescript/ui/video";
import { stringResource as commonString } from "../../../resources/common/strings.ts";
import { getString, stringResource } from "../../../resources/messages/strings.ts";

const rememberSharedLabels = () => {
  const locale = rememberLocale();
  return {
    play: stringResource("player_play"), pause: stringResource("player_pause"), replay: stringResource("player_replay"), seek: stringResource("player_seek"),
    position: (position: string, duration: string) => getString(locale, "player_position", position, duration),
    mute: stringResource("player_mute"), unmute: stringResource("player_unmute"), volume: stringResource("player_volume"),
    speed: stringResource("player_speed"), retry: commonString("retry"),
  };
};

export const rememberAudioLabels = (): Partial<AudioPlayerLabels> => ({ ...rememberSharedLabels(), error: stringResource("player_audio_error") });

export const rememberVideoLabels = (): Partial<VideoPlayerLabels> => {
  const broken = stringResource("player_video_error");
  return {
    ...rememberSharedLabels(),
    pictureInPicture: stringResource("player_pip"), exitPictureInPicture: stringResource("player_pip_exit"),
    fullscreen: stringResource("player_fullscreen"), exitFullscreen: stringResource("player_fullscreen_exit"),
    loading: commonString("loading"), live: stringResource("player_live"),
    error: { network: stringResource("player_offline"), decode: broken, unsupported: broken, unknown: broken },
  };
};
