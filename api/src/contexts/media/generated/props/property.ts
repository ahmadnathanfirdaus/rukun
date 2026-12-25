import { bush, house, palm } from "../drawing/landscape.ts";
import { at, circle, darker, ellipse, lighter, path, polygon, rect, repeat, stroke } from "../drawing/svg.ts";
import type { Draw } from "./draw.ts";

const lawn = ellipse(0, -6, 390, 44, "#7dae4c") + ellipse(0, -14, 330, 28, "#9ac465");

export const smallHouse: Draw = (c) => lawn + palm(-290, -10, 380, -24, "#3f8d5d") + house(0, -10, 420, lighter(c, 0.55), c) + bush(-190, -4, 0.9, "#3f8d5d") + bush(214, -4, 1, "#2f7d4f") + polygon([[-30, -8], [30, -8], [80, 24], [-80, 24]], "#e9dcc4");

export const twoStoreyHouse: Draw = (c) =>
  lawn + rect(-220, -240, 440, 230, "#fbf4e4") + rect(-160, -450, 380, 220, lighter(c, 0.5)) + polygon([[-196, -444], [-60, -550], [160, -550], [256, -444]], c) + polygon([[160, -550], [256, -444], [90, -444]], darker(c, 0.2)) + rect(-250, -252, 500, 24, darker(c, 0.25)) + rect(-200, -170, 150, 160, "#8c8a99", 5) + repeat(4, (i) => rect(-200, -146 + i * 36, 150, 5, "#6f6c7a")) + rect(-10, -160, 76, 150, "#7a4a35", 5) + circle(50, -84, 6, "#f2c14e") + rect(100, -170, 90, 80, "#9fd0dc", 5, 'stroke="#fffaf0" stroke-width="9"') + [-110, 20, 130].map((x) => rect(x, -390, 66, 90, "#9fd0dc", 4, 'stroke="#fffaf0" stroke-width="9"')).join("") + stroke("M-160 -262L220 -262M-160 -296L220 -296", "#fffaf0", 7) + repeat(9, (i) => rect(-160 + i * 46, -296, 6, 44, "#fffaf0")) + bush(-250, -4, 0.8, "#3f8d5d") + bush(260, -4, 1, "#2f7d4f");

export const boardingRoom: Draw = (c) =>
  rect(-300, -470, 600, 440, lighter(c, 0.6), 14) + rect(-300, -70, 600, 70, "#c98d5a", 8) + rect(60, -420, 180, 170, "#9fd0dc", 5, 'stroke="#fffaf0" stroke-width="14"') + rect(145, -420, 10, 170, "#fffaf0") + path("M36 -440L96 -440Q100 -340 48 -230L36 -230Z", c) + path("M264 -440L204 -440Q200 -340 252 -230L264 -230Z", c) + rect(-20, -190, 300, 60, "#fffaf0", 18) + rect(-20, -160, 300, 70, c, 14) + rect(-24, -96, 308, 34, "#8f5f41", 6) + ellipse(226, -196, 46, 22, "#ffffff") + rect(-270, -330, 150, 270, "#b97a4b", 8) + rect(-196, -316, 4, 240, "#8f5f41") + circle(-208, -190, 6, "#f2c14e") + circle(-182, -190, 6, "#f2c14e") + at(-90, -62, rect(-20, -100, 90, 10, "#8f5f41") + rect(-14, -92, 9, 92, "#8f5f41") + rect(54, -92, 9, 92, "#8f5f41") + rect(4, -160, 40, 60, "#fff1c2", 8)) + stroke("M-30 -470L-30 -420", "#5d5a66", 4) + path("M-62 -390Q-60 -422 -30 -422T2 -390Z", "#f2c14e");

export const landPlot: Draw = (c) =>
  polygon([[-340, -20], [-230, -190], [230, -190], [340, -20]], "#8fbf5a") + polygon([[-250, -44], [-172, -166], [172, -166], [250, -44]], "#a9d174", 'stroke="#fffaf0" stroke-width="7" stroke-dasharray="22 16"') + [[-250, -44], [-172, -166], [172, -166], [250, -44]].map(([x, y]) => rect(x - 8, y - 44, 16, 50, "#c98d5a", 4) + rect(x - 8, y - 44, 16, 14, "#e4572e", 4)).join("") + rect(-10, -330, 20, 250, "#8f5f41", 5) + rect(-150, -420, 300, 150, c, 14) + rect(-134, -404, 268, 118, lighter(c, 0.8), 8) + polygon([[-86, -310], [-86, -350], [-46, -386], [-6, -350], [-6, -310]], c) + stroke("M26 -372L104 -372M26 -346L104 -346M26 -320L76 -320", c, 11) + bush(-290, -150, 0.6, "#3f8d5d") + bush(280, -150, 0.7, "#2f7d4f");
