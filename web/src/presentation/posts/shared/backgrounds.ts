import { Modifier, type ModifierChain } from "compose-typescript";
import type { PostBackground } from "rukun-contract";

/** Dark enough everywhere for white text, except citrus, which carries dark text. */
const PAINT: Record<PostBackground, { background: string; color: string }> = {
  sunset: { background: "linear-gradient(135deg, #b3261e, #a8326f 60%, #6b3fa0)", color: "#ffffff" },
  ocean: { background: "linear-gradient(135deg, #0b5c8a, #14619f 50%, #1b3f8f)", color: "#ffffff" },
  forest: { background: "linear-gradient(135deg, #1d6b45, #14532d 60%, #1f4a3f)", color: "#ffffff" },
  berry: { background: "linear-gradient(135deg, #8e2464, #5b2a86)", color: "#ffffff" },
  night: { background: "linear-gradient(160deg, #1c2541, #0b132b 70%, #3a2f5b)", color: "#ffffff" },
  citrus: { background: "linear-gradient(135deg, #ffd84d, #ffb347)", color: "#3a2500" },
};

export const painted = (background: PostBackground): ModifierChain => Modifier.css(PAINT[background]);
