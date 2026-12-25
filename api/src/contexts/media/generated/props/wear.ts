import { at, circle, darker, ellipse, lighter, mix, path, rect, repeat, stroke, tile } from "../drawing/svg.ts";
import type { Draw } from "./draw.ts";

const hanger = (y: number): string => stroke(`M0 ${y - 46}Q0 ${y - 74} 22 ${y - 74}Q40 ${y - 92} 20 ${y - 106}T-14 ${y - 96}M0 ${y - 46}L-110 ${y + 14}M0 ${y - 46}L110 ${y + 14}`, "#a8743c", 11);
const motif = (c: string): string => {
  const gold = mix(c, "#f7d794", 0.7);
  return tile("motif", 76, 76, rect(0, 0, 76, 76, c) + [0, 90].map((a) => at(38, 38, ellipse(0, -18, 9, 18, gold) + ellipse(0, 18, 9, 18, gold), 1, a)).join("") + [[0, 0], [76, 0], [0, 76], [76, 76]].map(([x, y]) => circle(x, y, 8, gold)).join(""), "rotate(45)");
};

export const batikShirt: Draw = (c) =>
  hanger(-440) + motif(c) + path("M-100 -450L-220 -396L-300 -230L-210 -190L-170 -260L-170 -10L170 -10L170 -260L210 -190L300 -230L220 -396L100 -450Q0 -400 -100 -450Z", "url(#motif)") + path("M-100 -450L0 -340L100 -450L132 -434L40 -300L0 -330L-40 -300L-132 -434Z", darker(c, 0.25)) + stroke("M0 -330L0 -14", darker(c, 0.3), 6) + repeat(5, (i) => circle(14, -290 + i * 62, 7, "#fff7e6")) + stroke("M-170 -260L-160 -330M170 -260L160 -330", darker(c, 0.35), 6);

export const jacket: Draw = (c) =>
  hanger(-450) + path("M-110 -470L-230 -404L-280 -60L-196 -44L-176 -260L-176 0L176 0L176 -260L196 -44L280 -60L230 -404L110 -470Z", c) + path("M-110 -470Q0 -520 110 -470L120 -400Q0 -330 -120 -400Z", darker(c, 0.2)) + rect(-7, -380, 14, 380, "#e9e6df") + rect(-176, -34, 352, 34, darker(c, 0.25), 6) + rect(-278, -92, 84, 36, darker(c, 0.25), 8) + rect(194, -92, 84, 36, darker(c, 0.25), 8) + stroke("M-130 -190L-60 -160M130 -190L60 -160", darker(c, 0.35), 11) + rect(44, -320, 90, 60, lighter(c, 0.35), 8);

export const dress: Draw = (c) =>
  hanger(-480) + path("M-90 -500L-150 -470L-196 -380L-140 -350L-104 -396L-96 -300L-240 -20Q0 30 240 -20L96 -300L104 -396L140 -350L196 -380L150 -470L90 -500Q0 -430 -90 -500Z", c) + path("M-96 -300L96 -300L104 -264L-114 -264Z", "#f2c14e") + stroke("M-60 -250L-120 0M0 -250L0 8M60 -250L120 0", darker(c, 0.2), 6) + repeat(16, (i) => circle(-140 + (i % 6) * 56 - (i % 2) * 10, -60 - Math.floor(i / 6) * 62, 9, lighter(c, 0.55)));

export const sneakers: Draw = (c) => {
  const shoe = path("M-230 -40Q-250 -170 -200 -230L-110 -210Q-90 -180 -50 -186L110 -110Q220 -96 232 -40Z", c) + path("M-230 -120Q-244 -190 -200 -230L-150 -218Q-170 -160 -150 -90L-232 -90Z", darker(c, 0.25)) + path("M110 -110Q220 -96 232 -40L120 -40Q90 -80 110 -110Z", "#fffaf0") + rect(-242, -48, 484, 44, "#fffaf0", 20) + rect(-242, -20, 484, 20, "#b9bbc7", 10) + stroke("M-70 -180L-20 -112M-20 -158L26 -92M30 -134L66 -76", "#fffaf0", 13) + stroke("M-140 -60Q-60 -60 -30 -110", "#fffaf0", 16);
  return at(50, -120, shoe, 0.86, -8) + at(-40, 0, shoe);
};

export const handbag: Draw = (c) =>
  stroke("M-120 -300Q-120 -480 0 -480T120 -300", darker(c, 0.3), 26) + path("M-210 -320L210 -320L250 -40Q252 0 212 0L-212 0Q-252 0 -250 -40Z", c) + path("M-210 -320L210 -320L222 -230Q0 -130 -222 -230Z", darker(c, 0.16)) + rect(-34, -220, 68, 60, "#f2c14e", 12) + circle(0, -190, 11, darker(c, 0.4)) + stroke("M-216 -30L216 -30", lighter(c, 0.35), 5, 'stroke-dasharray="14 14"') + circle(-120, -306, 13, "#f2c14e") + circle(120, -306, 13, "#f2c14e");

export const backpack: Draw = (c) =>
  stroke("M-60 -480Q0 -560 60 -480", darker(c, 0.35), 20) + rect(-240, -260, 80, 220, darker(c, 0.2), 30) + rect(160, -260, 80, 220, darker(c, 0.2), 30) + path("M-190 -340Q-190 -500 0 -500T190 -340L190 -50Q190 0 140 0L-140 0Q-190 0 -190 -50Z", c) + stroke("M-150 -330Q-140 -440 0 -440T150 -330", darker(c, 0.3), 9) + rect(-140, -240, 280, 190, lighter(c, 0.14), 30) + stroke("M-110 -200L110 -200", darker(c, 0.35), 9) + rect(84, -206, 14, 50, "#f2c14e", 6) + rect(-44, -380, 88, 60, "#fffaf0", 10);

export const watch: Draw = (c) =>
  rect(-66, -540, 132, 540, darker(c, 0.1), 30) + repeat(4, (i) => circle(0, -30 - i * 30, 7, darker(c, 0.45))) + stroke("M-50 -500L-50 -420M50 -500L50 -420M-50 -110L-50 -30M50 -110L50 -30", lighter(c, 0.35), 4, 'stroke-dasharray="10 10"') + circle(0, -270, 152, "#c4c6d0") + circle(0, -270, 130, "#fffaf0") + repeat(12, (i) => at(0, -270, rect(-4, -118, 8, i % 3 ? 14 : 26, "#33303c", 3), 1, i * 30)) + stroke("M0 -270L0 -350", "#33303c", 11) + stroke("M0 -270L56 -240", "#33303c", 11) + stroke("M0 -270L-30 -190", "#e4572e", 5) + circle(0, -270, 11, "#e4572e") + rect(148, -288, 24, 36, "#a5a8b6", 6);
