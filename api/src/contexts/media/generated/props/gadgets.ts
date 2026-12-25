import { at, circle, darker, ellipse, lighter, mix, path, polygon, rect, repeat, stroke } from "../drawing/svg.ts";
import type { Draw } from "./draw.ts";

export const phone: Draw = (c) =>
  at(-60, 0, rect(-120, -500, 240, 500, darker(c, 0.1), 38) + rect(-104, -484, 208, 468, c, 28) + rect(-92, -472, 92, 116, darker(c, 0.22), 26) + [[-64, -442], [-64, -390], [-26, -416]].map(([x, y]) => circle(x, y, 19, "#26242f") + circle(x - 5, y - 5, 6, "#6f8fa8")).join(""), 1, -7)
  + at(92, 0, rect(-124, -510, 248, 510, "#26242f", 40) + rect(-110, -496, 220, 482, mix(c, "#fdf3dc", 0.55), 28) + path("M-110 -200Q-30 -300 40 -220T110 -250L110 -42Q110 -14 82 -14L-82 -14Q-110 -14 -110 -42Z", lighter(c, 0.2)) + path("M-110 -120Q-20 -190 40 -130T110 -140L110 -42Q110 -14 82 -14L-82 -14Q-110 -14 -110 -42Z", c) + circle(46, -380, 34, "#fff4cd") + rect(-26, -486, 52, 14, "#26242f", 7) + repeat(4, (i) => rect(-90 + i * 48, -70, 36, 36, "#ffffff", 10, 'opacity=".75"')), 1, 5);

export const laptop: Draw = (c) =>
  rect(-236, -350, 472, 312, "#2f2d3a", 20) + rect(-218, -332, 436, 272, mix(c, "#fdf3dc", 0.6), 6) + path("M-218 -150Q-100 -270 0 -180T218 -210L218 -60L-218 -60Z", lighter(c, 0.15)) + path("M-218 -100Q-80 -190 40 -120T218 -130L218 -60L-218 -60Z", darker(c, 0.1)) + circle(120, -270, 30, "#fff4cd")
  + path("M-236 -40L236 -40L300 -8Q302 0 290 0L-290 0Q-302 0 -300 -8Z", "#c4c6d0") + polygon([[-206, -34], [206, -34], [232, -18], [-232, -18]], "#8f92a3") + rect(-56, -14, 112, 8, "#a5a8b6", 4);

export const television: Draw = (c) =>
  rect(-300, -430, 600, 360, "#26242f", 16) + rect(-284, -414, 568, 326, mix(c, "#7fb3d5", 0.5), 6) + path("M-284 -200Q-160 -320 -20 -210T284 -250L284 -88L-284 -88Z", "#5fa37a") + path("M-284 -150Q-120 -230 60 -150T284 -170L284 -88L-284 -88Z", "#3f7d5a") + circle(170, -340, 34, "#fff1c2") + polygon([[-284, -414], [-60, -414], [-190, -88], [-284, -88]], "#ffffff", 'opacity=".12"') + stroke("M-150 -70L-184 -4M150 -70L184 -4", "#4a4857", 13) + rect(-226, -8, 86, 8, "#4a4857", 4) + rect(140, -8, 86, 8, "#4a4857", 4);

export const headphones: Draw = (c) =>
  stroke("M-172 -190C-190 -470 190 -470 172 -190", "#33303c", 40) + stroke("M-172 -190C-190 -470 190 -470 172 -190", c, 22) + [-1, 1].map((side) => at(side * 172, -150, rect(-52, -110, 104, 200, darker(c, 0.15), 48) + rect(-34 - side * 24, -122, 76, 224, "#33303c", 36) + rect(-10 + side * 16, -90, 20, 160, lighter(c, 0.3), 10))).join("");

export const camera: Draw = (c) =>
  rect(-110, -372, 180, 70, "#3a3745", 16) + rect(-250, -320, 500, 320, "#3a3745", 34) + rect(-250, -236, 500, 150, c) + rect(150, -350, 60, 34, "#e4572e", 10) + rect(-220, -346, 70, 30, "#8c8a99", 8) + circle(0, -160, 132, "#26242f") + circle(0, -160, 112, "#8c8a99") + circle(0, -160, 96, "#26242f") + circle(0, -160, 66, "#3f6079") + circle(0, -160, 36, "#22384a") + ellipse(-28, -190, 24, 15, "#cfe6ee", 'opacity=".8"') + rect(156, -290, 62, 36, "#fff1c2", 8);

export const speaker: Draw = (c) =>
  rect(-260, -270, 520, 260, c, 60) + rect(-236, -246, 472, 212, darker(c, 0.35), 44) + [-120, 120].map((x) => circle(x, -140, 84, "#33303c") + circle(x, -140, 66, darker(c, 0.1)) + circle(x, -140, 28, "#33303c") + circle(x - 10, -150, 8, "#ffffff", 'opacity=".6"')).join("") + stroke("M-150 -268Q-150 -350 0 -350T150 -268", darker(c, 0.2), 22) + repeat(3, (i) => circle(-22 + i * 22, -62, 6, "#fff1c2")) + rect(-200, -12, 60, 12, "#33303c", 5) + rect(140, -12, 60, 12, "#33303c", 5);

export const fan: Draw = (c) =>
  ellipse(0, -10, 130, 24, darker(c, 0.2)) + rect(-14, -210, 28, 200, "#c4c6d0", 8) + circle(0, -350, 178, "#f4f1ea", `stroke="${darker(c, 0.1)}" stroke-width="13"`) + repeat(4, (i) => at(0, -350, path("M0 0C-10 -60 10 -140 76 -138C112 -120 80 -40 0 0Z", lighter(c, i % 2 ? 0.1 : 0.25)), 1, i * 90)) + repeat(12, (i) => at(0, -350, stroke("M0 -40L0 -172", "#a5a8b6", 3), 1, i * 30)) + circle(0, -350, 112, "none", 'stroke="#a5a8b6" stroke-width="3"') + circle(0, -350, 38, c) + circle(-8, -358, 12, lighter(c, 0.5));
