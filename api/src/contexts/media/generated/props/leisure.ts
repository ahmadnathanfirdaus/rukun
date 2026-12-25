import { at, circle, clipped, darker, ellipse, lighter, path, polygon, rect, repeat, stroke } from "../drawing/svg.ts";
import { football } from "../photos/nature.ts";
import type { Draw } from "./draw.ts";

export const guitar: Draw = (c) => at(0, -10, rect(-22, -520, 44, 260, "#6b4030", 6) + repeat(7, (i) => rect(-22, -480 + i * 32, 44, 5, "#d9b98c")) + path("M-34 -590L34 -590L28 -510L-28 -510Z", "#4a2c22") + repeat(3, (i) => circle(-44, -580 + i * 26, 8, "#e9c46a") + circle(44, -580 + i * 26, 8, "#e9c46a"))
  + path("M0 -300C70 -310 116 -276 106 -226C100 -196 112 -180 132 -156C176 -96 120 0 0 0S-176 -96 -132 -156C-112 -180 -100 -196 -106 -226C-116 -276 -70 -310 0 -300Z", c) + path("M0 -286C60 -294 100 -268 92 -226C88 -190 100 -172 118 -148C156 -94 106 -14 0 -14S-156 -94 -118 -148C-100 -172 -88 -190 -92 -226C-100 -268 -60 -294 0 -286Z", lighter(c, 0.18)) + circle(0, -184, 46, darker(c, 0.35)) + circle(0, -184, 36, "#33202a") + rect(-58, -80, 116, 20, "#4a2c22", 6) + repeat(4, (i) => stroke(`M${-12 + i * 8} -560L${-12 + i * 8} -72`, "#fff3dc", 2)), 1, 9);

export const footballKit: Draw = (c) =>
  path("M-70 -470L-180 -420L-250 -290L-170 -250L-140 -300L-140 -40L140 -40L140 -300L170 -250L250 -290L180 -420L70 -470Q0 -430 -70 -470Z", c) + path("M-70 -470Q0 -380 70 -470L92 -460Q0 -350 -92 -460Z", "#fffaf0") + rect(-140, -190, 280, 34, lighter(c, 0.55)) + path("M-26 -330L20 -330L-4 -210L-34 -210L-14 -300L-32 -300Z", "#fffaf0") + at(170, -94, football, 1.04);

export const aquarium: Draw = (c, random) => {
  const fish = (x: number, y: number, s: number, color: string) => at(x, y, path("M-50 0Q0 -44 46 0Q0 44 -50 0Z", color) + polygon([[-42, 0], [-84, -28], [-84, 28]], darker(color, 0.12)) + circle(24, -6, 6, "#26242f") + stroke("M0 -20Q-10 0 0 20", lighter(color, 0.5), 5), s);
  return rect(-280, -380, 560, 350, "#cdeaf0", 14) + rect(-268, -330, 536, 290, "#7cc4d6") + path("M-268 -80Q-140 -120 0 -86T268 -96L268 -40L-268 -40Z", "#e9c98f") + repeat(4, (i) => stroke(`M${-220 + i * 26} -70q-24 -50 0 -96t0 -${60 + i * 16}`, i % 2 ? "#3f8d5d" : "#5fa86c", 11)) + ellipse(150, -84, 60, 34, "#8c8a99") + ellipse(200, -76, 40, 24, "#a5a8b6")
    + fish(-60, -230, 1.1, c) + fish(110, -270, 0.8, "#f2a541") + fish(60, -170, 0.7, "#fffaf0") + repeat(7, () => circle(random.int(-200, 230), random.int(-310, -150), random.int(5, 11), "#ffffff", 'opacity=".6"')) + rect(-292, -404, 584, 32, "#3a3745", 10) + rect(-292, -34, 584, 34, "#3a3745", 8) + polygon([[-260, -366], [-190, -366], [-240, -50], [-262, -50]], "#ffffff", 'opacity=".25"');
};

export const bookStack: Draw = (c) => {
  const covers = [c, "#f2c14e", "#2f8f9d", "#d1495b", "#4a4e69"];
  return repeat(5, (i) => at([0, 16, -14, 10, -6][i], -i * 70, rect(-230 + i * 12, -70, 460 - i * 24, 68, covers[i], 10) + rect(-210 + i * 12, -58, 442 - i * 24, 44, "#fff7e6", 5) + rect(-230 + i * 12, -70, 60, 68, darker(covers[i], 0.12), 10) + stroke(`M${-150 + i * 12} -44L${220 - i * 12} -44M${-150 + i * 12} -28L${220 - i * 12} -28`, "#dccfb8", 3))) + at(40, -354, path("M0 0C-70 -26 -150 -26 -190 -6L-190 -110C-150 -130 -70 -130 0 -100Z", "#fffaf0") + path("M0 0C70 -26 150 -26 190 -6L190 -110C150 -130 70 -130 0 -100Z", "#f1e7d3") + stroke("M-160 -84Q-90 -100 -30 -76M-160 -56Q-90 -72 -30 -48M160 -84Q90 -100 30 -76M160 -56Q90 -72 30 -48", "#b9ab98", 5), 1, -4);
};

export const tentKit: Draw = (c) =>
  polygon([[-300, 0], [-60, -320], [220, 0]], c) + polygon([[-60, -320], [80, -320], [300, 0], [220, 0]], darker(c, 0.22)) + polygon([[-170, 0], [-60, -230], [60, 0]], "#4a2f2a") + polygon([[-170, 0], [-60, -230], [-100, 0]], lighter(c, 0.4)) + stroke("M-60 -320L-330 -10M80 -320L330 -10", "#fffaf0", 5) + at(230, 0, rect(-50, -110, 100, 110, "#3f8d5d", 20) + rect(-50, -76, 100, 14, "#2c6844") + rect(-26, -140, 52, 36, "#2c6844", 13));

export const chess: Draw = (c) =>
  polygon([[-290, -60], [-190, -190], [190, -190], [290, -60]], "#f4e3c4") + repeat(4, (row) => repeat(8, (i) => {
    if ((i + row) % 2) return "";
    const edge = (r: number, k: number): [number, number] => [(-190 - r * 25) + k * ((380 + r * 50) / 8), -190 + r * 32.5];
    return polygon([edge(row, i), edge(row, i + 1), edge(row + 1, i + 1), edge(row + 1, i)], c);
  })) + polygon([[-290, -60], [290, -60], [290, -16], [-290, -16]], "#8f5f41") + [[-130, -110, "#fffaf0", 1], [-30, -150, "#33303c", 0.8], [70, -100, "#33303c", 1.05], [160, -130, "#fffaf0", 0.9]].map(([x, y, color, s]) => at(x as number, y as number, ellipse(0, 0, 40, 13, darker(color as string, 0.2)) + path("M-30 0Q-10 -40 -16 -90L16 -90Q10 -40 30 0Z", color as string) + ellipse(0, -92, 27, 9, color as string) + circle(0, -122, 26, color as string), s as number)).join("");

export const stroller: Draw = (c) =>
  stroke("M-120 -130L120 -60M130 -180L-90 -60M130 -180L240 -410L290 -420", "#5d5a66", 15) + path("M-210 -330L180 -330Q180 -160 0 -160T-210 -330Z", c) + path("M-210 -330Q-210 -520 0 -530L0 -330Z", darker(c, 0.16)) + stroke("M-140 -330Q-130 -460 0 -530M-60 -330Q-50 -440 0 -530", lighter(c, 0.35), 6) + path("M0 -330L180 -330Q178 -270 140 -230Q60 -250 0 -330Z", lighter(c, 0.4)) + rect(-216, -344, 402, 24, darker(c, 0.3), 11) + [-130, 130].map((x) => circle(x, -56, 56, "#2b2a3a") + circle(x, -56, 34, "#e9e6df") + circle(x, -56, 11, "#5d5a66")).join("") + rect(256, -436, 70, 26, "#33303c", 13);

export const teddy: Draw = (c) => {
  const light = lighter(c, 0.45);
  return circle(-92, -430, 48, c) + circle(92, -430, 48, c) + circle(-92, -430, 26, light) + circle(92, -430, 26, light) + ellipse(-150, -190, 48, 84, darker(c, 0.1), 'transform="rotate(34 -150 -190)"') + ellipse(150, -190, 48, 84, darker(c, 0.1), 'transform="rotate(-34 150 -190)"') + ellipse(0, -140, 140, 140, c) + ellipse(0, -124, 84, 94, light) + ellipse(-100, -40, 66, 54, darker(c, 0.1)) + ellipse(100, -40, 66, 54, darker(c, 0.1)) + circle(-106, -40, 28, light) + circle(106, -40, 28, light)
    + circle(0, -350, 124, c) + ellipse(0, -316, 56, 44, light) + ellipse(0, -336, 20, 14, "#33262a") + stroke("M0 -322L0 -306Q-14 -294 -26 -304M0 -306Q14 -294 26 -304", "#33262a", 6) + circle(-46, -368, 11, "#33262a") + circle(46, -368, 11, "#33262a") + polygon([[-70, -250], [0, -232], [-70, -206]], "#e4572e") + polygon([[70, -250], [0, -232], [70, -206]], "#e4572e") + circle(0, -230, 16, "#c8431f");
};

export const blocks: Draw = (c) => {
  const cube = (x: number, y: number, color: string, mark: string) => at(x, y, rect(-85, -170, 170, 170, color, 16) + rect(-66, -151, 132, 132, lighter(color, 0.35), 10) + mark);
  return cube(-180, 0, c, circle(0, -85, 40, c)) + cube(0, 0, "#f2c14e", polygon([[0, -132], [46, -46], [-46, -46]], "#d99a2b")) + cube(180, 0, "#2f8f9d", rect(-36, -121, 72, 72, "#2f8f9d", 6)) + cube(-90, -172, "#7dae4c", path("M0 -126L13 -98L44 -94L21 -73L27 -42L0 -57L-27 -42L-21 -73L-44 -94L-13 -98Z", "#5a8a32")) + cube(92, -172, "#d1495b", stroke("M-30 -85L30 -85M0 -115L0 -55", "#d1495b", 19)) + at(0, -344, polygon([[-96, 0], [0, -110], [96, 0]], "#8d5a97") + polygon([[0, -110], [96, 0], [30, 0]], "#744a7d"));
};

export const crib: Draw = (c) =>
  rect(-280, -380, 26, 380, "#c98d5a", 9) + rect(254, -380, 26, 380, "#c98d5a", 9) + rect(-260, -190, 520, 70, "#fffaf0", 20) + rect(-260, -170, 300, 60, c, 18) + repeat(4, (i) => circle(-210 + i * 68, -140, 12, lighter(c, 0.5))) + ellipse(170, -200, 74, 30, "#ffffff") + rect(-280, -340, 560, 24, "#d9a673", 10) + rect(-280, -96, 560, 28, "#d9a673", 10) + repeat(9, (i) => rect(-226 + i * 53, -330, 14, 250, "#d9a673", 6)) + circle(-267, -388, 19, "#d9a673") + circle(267, -388, 19, "#d9a673") + clipped("moon", '<rect x="-60" y="-560" width="200" height="160"/>', circle(40, -470, 40, "#f2c14e") + circle(58, -482, 34, "#fff3dc", 'opacity=".9"'));
