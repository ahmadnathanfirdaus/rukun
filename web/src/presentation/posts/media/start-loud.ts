import type { PlayerState } from "compose-typescript/video";

/** Some browsers do not count a click from before the player was there. Without sound they always play. */
export const startLoud = async (player: PlayerState): Promise<void> => {
  if ((await player.play()) || player.error || player.isMuted) return;
  player.setMuted(true);
  void player.play();
};
