import { at, circle, darker, ellipse, lighter, path, polygon, rect, repeat, stroke } from "../drawing/svg.ts";
import type { Draw } from "./draw.ts";

const WOOD = "#b97a4b";

export const armchair: Draw = (c) =>
  polygon([[-190, -60], [-160, -60], [-178, 0], [-196, 0]], "#7f5236") + polygon([[190, -60], [160, -60], [178, 0], [196, 0]], "#7f5236") + rect(-176, -430, 352, 330, c, 70) + rect(-150, -404, 300, 230, lighter(c, 0.1), 50) + stroke("M-60 -330l0 .1M60 -330l0 .1M0 -270l0 .1", darker(c, 0.3), 13) + rect(-250, -280, 116, 230, darker(c, 0.1), 50) + rect(134, -280, 116, 230, darker(c, 0.1), 50) + rect(-146, -196, 292, 92, lighter(c, 0.2), 30) + rect(-150, -120, 300, 70, darker(c, 0.16), 14) + at(-10, -246, rect(-60, -52, 120, 104, "#f2c14e", 20) + stroke("M-36 -20L36 -20M-36 0L36 0M-36 20L36 20", "#d99a2b", 6), 1, 10);

export const sofa: Draw = (c) =>
  repeat(2, (i) => rect(-250 + i * 460, -40, 26, 40, "#7f5236", 5)) + rect(-262, -300, 524, 220, c, 50) + rect(-240, -280, 232, 150, lighter(c, 0.1), 30) + rect(8, -280, 232, 150, lighter(c, 0.1), 30) + rect(-300, -220, 92, 186, darker(c, 0.12), 42) + rect(208, -220, 92, 186, darker(c, 0.12), 42) + rect(-214, -160, 214, 76, lighter(c, 0.22), 22) + rect(2, -160, 212, 76, lighter(c, 0.22), 22) + rect(-214, -92, 428, 56, darker(c, 0.18), 12) + at(-150, -196, rect(-46, -42, 92, 84, "#f2c14e", 16), 1, -12) + at(150, -196, rect(-46, -42, 92, 84, "#fff3dc", 16), 1, 12);

export const floorLamp: Draw = (c) =>
  circle(0, -430, 210, "#fff1c2", 'opacity=".35"') + ellipse(0, -10, 100, 18, "#5d5a66") + rect(-8, -370, 16, 360, "#5d5a66", 6) + path("M-140 -350L-84 -530L84 -530L140 -350Z", c) + path("M40 -350L24 -530L84 -530L140 -350Z", darker(c, 0.15), 'opacity=".6"') + ellipse(0, -350, 140, 18, "#ffe9a8") + stroke("M70 -340L70 -270", "#5d5a66", 4) + circle(70, -262, 9, "#e9c46a");

export const woodTable: Draw = (c) =>
  polygon([[-250, -250], [-210, -250], [-226, 0], [-254, 0]], darker(WOOD, 0.2)) + polygon([[250, -250], [210, -250], [226, 0], [254, 0]], darker(WOOD, 0.2)) + rect(-250, -262, 500, 50, darker(WOOD, 0.1), 5) + rect(-300, -296, 600, 40, "#d79c68", 10) + rect(-60, -250, 120, 28, WOOD, 5) + circle(0, -236, 6, "#5b3a28") + at(-120, -296, path("M-44 0L-52 -90L52 -90L44 0Z", c) + repeat(5, (i) => at(0, -80, path("M0 0C-20 -40 -18 -90 0 -120C18 -90 20 -40 0 0Z", i % 2 ? "#3f8d5d" : "#5fa86c"), 1, -56 + i * 28))) + at(130, -296, rect(-90, -26, 180, 26, "#f2c14e", 4) + rect(-76, -50, 150, 24, "#2f8f9d", 4));

export const riceCooker: Draw = (c) =>
  path("M-190 -240L190 -240L176 -50Q172 -14 136 -14L-136 -14Q-172 -14 -176 -50Z", c) + path("M70 -240L190 -240L176 -50Q172 -14 136 -14L60 -14Z", darker(c, 0.14), 'opacity=".6"') + path("M-200 -240Q-190 -360 0 -360T200 -240Z", lighter(c, 0.35)) + rect(-206, -256, 412, 28, "#8c8a99", 13) + rect(-54, -386, 108, 34, "#5d5a66", 15) + rect(-70, -170, 140, 110, "#fffaf0", 20) + circle(-30, -116, 18, "#e4572e") + circle(30, -116, 18, "#7dae4c") + rect(-40, -84, 80, 10, "#c4c6d0", 5) + rect(-250, -210, 60, 30, "#5d5a66", 13) + rect(190, -210, 60, 30, "#5d5a66", 13) + rect(-140, -14, 50, 14, "#33303c", 5) + rect(90, -14, 50, 14, "#33303c", 5);

export const bookshelf: Draw = (c, random) => {
  const colors = ["#e4572e", "#f2c14e", "#2f8f9d", "#f4efe4", "#8d5a97", "#7dae4c", c];
  return rect(-200, -560, 400, 560, WOOD, 8) + repeat(4, (row) => rect(-180, -540 + row * 134, 360, 118, darker(WOOD, 0.45)) + repeat(row % 2 ? 7 : 9, (i) => {
    const height = random.int(70, 104);
    return rect(-174 + i * 29, -422 + row * 134 - height, 25, height, random.pick(colors), 3);
  }) + (row % 2 ? at(120, -422 + row * 134, path("M-34 0L-40 -50L40 -50L34 0Z", c) + circle(-20, -66, 24, "#3f8d5d") + circle(18, -70, 26, "#5fa86c")) : at(130, -422 + row * 134, circle(0, -32, 32, "#f2c14e") + circle(0, -32, 18, "#fff1c2"))));
};

export const potted: Draw = (c) =>
  repeat(7, (i) => at(0, -190, path("M0 0C-60 -110 -50 -250 0 -330C50 -250 60 -110 0 0Z", i % 2 ? "#3f8d5d" : "#5fa86c") + stroke("M0 -20L0 -280", "#8cc58a", 5), 0.8 + (i % 3) * 0.13, -72 + i * 24)) + path("M-130 -210L130 -210L100 0L-100 0Z", c) + path("M36 -210L130 -210L100 0L46 0Z", darker(c, 0.2), 'opacity=".5"') + rect(-146, -236, 292, 46, lighter(c, 0.15), 10) + stroke("M-108 -110Q-72 -140 -36 -110T36 -110T108 -110", lighter(c, 0.45), 8);

export const cookware: Draw = (c) =>
  rect(-210, -200, 420, 200, c, 34) + rect(60, -200, 150, 200, darker(c, 0.15), 34, 'opacity=".5"') + rect(-290, -160, 90, 34, "#33303c", 15) + rect(200, -160, 90, 34, "#33303c", 15) + rect(-224, -224, 448, 34, lighter(c, 0.3), 15) + path("M-200 -224Q-190 -300 0 -300T200 -224Z", lighter(c, 0.15)) + circle(0, -318, 26, "#33303c") + stroke("M-160 -150L-160 -70", lighter(c, 0.5), 13) + at(-120, -330, stroke("M0 0q-20 -30 0 -60t0 -60M80 -30q-20 -30 0 -60t0 -50", "#ffffff", 9, 'opacity=".6"'));

export const toolbox: Draw = (c) =>
  stroke("M-110 -230Q-110 -330 0 -330T110 -230", "#33303c", 26) + rect(-270, -230, 540, 230, c, 20) + rect(-270, -150, 540, 24, darker(c, 0.3)) + rect(-60, -176, 120, 74, "#f2c14e", 10) + rect(-20, -150, 40, 24, "#33303c", 6) + rect(-240, -90, 130, 60, darker(c, 0.18), 8) + rect(110, -90, 130, 60, darker(c, 0.18), 8) + at(-200, -230, rect(-12, -150, 24, 150, "#c4c6d0", 4) + rect(-26, -190, 52, 60, "#8c8a99", 8)) + at(190, -230, rect(-16, -80, 32, 80, "#e9a23b", 8) + rect(-7, -180, 14, 100, "#c4c6d0", 3));

export const box: Draw = (c) =>
  polygon([[-230, -260], [0, -200], [0, 0], [-230, -60]], "#d2a06b") + polygon([[230, -260], [0, -200], [0, 0], [230, -60]], "#b98452") + polygon([[-230, -260], [0, -320], [230, -260], [0, -200]], "#8f6239") + polygon([[-230, -260], [0, -200], [-70, -130], [-310, -200]], "#e2b684") + polygon([[230, -260], [0, -200], [70, -130], [310, -200]], "#cf9a63") + circle(-60, -330, 60, c) + rect(20, -420, 80, 150, lighter(c, 0.3), 10) + rect(34, -396, 52, 60, "#fffaf0", 5) + polygon([[-230, -260], [0, -200], [0, -180], [-230, -240]], "#b98452", 'opacity=".5"') + polygon([[-150, -170], [-90, -154], [-90, -90], [-150, -106]], "#fffaf0");

export const cookieJar: Draw = (c, random) =>
  rect(-140, -330, 280, 330, "#e8f3f3", 50) + repeat(5, (row) => repeat(4, (i) => circle(-88 + i * 58 + (row % 2) * 8, -42 - row * 50, 31, row % 2 ? "#d99c58" : "#c98a45") + repeat(3, () => circle(-88 + i * 58 + (row % 2) * 8 + random.int(-14, 14), -42 - row * 50 + random.int(-14, 14), 4, "#5b3522")))) + rect(-150, -390, 300, 70, c, 20) + rect(-150, -350, 300, 14, darker(c, 0.2)) + rect(-90, -190, 180, 96, "#fffaf0", 10) + stroke("M-56 -156L56 -156M-40 -128L40 -128", c, 9) + rect(-118, -300, 22, 250, "#ffffff", 10, 'opacity=".55"');
