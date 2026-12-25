import { circle, darker, lighter, path, polygon, rect, repeat, stroke } from "../drawing/svg.ts";
import type { Draw } from "./draw.ts";

const wheel = (x: number, y: number, radius: number): string => circle(x, y, radius, "#2b2a3a") + circle(x, y, radius * 0.62, "#c4c6d0") + circle(x, y, radius * 0.2, "#5d5a66");

export const scooter: Draw = (c) =>
  wheel(-190, -72, 72) + wheel(196, -72, 72)
  + path("M-60 -96L70 -96Q100 -96 112 -130L168 -330L214 -330L170 -120Q158 -62 104 -62L-60 -62Z", c) + path("M-262 -118Q-250 -236 -130 -246L20 -246Q42 -170 -30 -96L-100 -72Q-120 -150 -190 -150Q-236 -150 -262 -118Z", c)
  + path("M-262 -118Q-250 -190 -190 -196L-60 -196Q-30 -196 -30 -170Q-34 -130 -100 -72Q-120 -150 -190 -150Q-236 -150 -262 -118Z", darker(c, 0.18)) + path("M-196 -252Q-190 -290 -150 -290L10 -282Q42 -278 34 -244Z", "#3a3542")
  + path("M130 -150Q190 -166 250 -112L262 -92Q200 -130 138 -108Z", darker(c, 0.1)) + stroke("M176 -330L196 -72", "#8c8a99", 14) + path("M160 -350Q190 -376 226 -350L236 -290Q196 -272 168 -296Z", lighter(c, 0.15)) + circle(226, -322, 20, "#fff1c2") + stroke("M184 -352L148 -392M184 -352L120 -372", "#2b2a3a", 13) + stroke("M196 -360L216 -420", "#8c8a99", 7) + circle(220, -430, 20, "#9fc7d6", 'stroke="#2b2a3a" stroke-width="6"')
  + rect(-276, -180, 30, 20, "#e4413a", 7) + rect(-40, -80, 120, 12, "#3a3542", 5);

export const car: Draw = (c) =>
  path("M-300 -76L-300 -166Q-296 -196 -260 -202L-190 -214L-120 -302Q-106 -318 -80 -318L70 -318Q96 -318 114 -302L198 -212L266 -196Q304 -186 304 -146L304 -76Q304 -58 284 -58L-280 -58Q-300 -58 -300 -76Z", c)
  + path("M-160 -210L-98 -290L-16 -290L-16 -210Z", "#5b7f96") + path("M6 -290L66 -290Q82 -290 94 -278L158 -210L6 -210Z", "#5b7f96") + polygon([[-140, -216], [-92, -280], [-60, -280], [-108, -216]], "#a9cfdd") + polygon([[24, -216], [24, -284], [54, -284], [84, -216]], "#a9cfdd", 'opacity=".7"')
  + rect(-300, -112, 604, 26, darker(c, 0.18)) + stroke("M-4 -208L-4 -86M-168 -206Q-184 -150 -166 -88M168 -206Q180 -150 160 -88", darker(c, 0.28), 4) + rect(-56, -178, 34, 9, darker(c, 0.35), 4) + rect(28, -178, 34, 9, darker(c, 0.35), 4)
  + path("M262 -190Q300 -180 302 -152L262 -156Z", "#fff1c2") + rect(-302, -178, 20, 34, "#e4413a", 5) + circle(-178, -62, 78, darker(c, 0.45)) + circle(182, -62, 78, darker(c, 0.45)) + wheel(-178, -62, 62) + wheel(182, -62, 62);

export const bicycle: Draw = (c) => {
  const spokes = (x: number) => circle(x, -124, 116, "none", 'stroke="#2b2a3a" stroke-width="13"') + circle(x, -124, 105, "none", 'stroke="#c4c6d0" stroke-width="5"') + repeat(6, (i) => stroke(`M${Math.round(x + Math.cos(i * 0.524) * 102)} ${Math.round(-124 + Math.sin(i * 0.524) * 102)}L${Math.round(x - Math.cos(i * 0.524) * 102)} ${Math.round(-124 - Math.sin(i * 0.524) * 102)}`, "#b9bbc7", 2.5));
  return spokes(-190) + spokes(196) + stroke("M-190 -124L-94 -304L98 -304L-22 -118ZM-190 -124L-22 -118M-22 -118L-106 -330M96 -318L196 -124", c, 17) + stroke("M96 -318L80 -386L130 -396Q168 -396 160 -360", "#3a3542", 13) + path("M-160 -348Q-108 -364 -54 -340Q-62 -324 -110 -324Q-146 -326 -160 -348Z", "#6b3e2e")
    + circle(-22, -118, 26, "#5d5a66") + stroke("M-22 -118L10 -74M-8 -72L28 -76", "#2b2a3a", 10) + path("M128 -330L232 -330L216 -250L144 -250Z", "#d9a35f") + stroke("M136 -304L224 -304M142 -276L218 -276M162 -330L168 -250M196 -330L194 -250", "#a8743c", 5);
};
