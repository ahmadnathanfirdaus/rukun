import { MOODS, type Stage } from "../drawing/landscape.ts";
import { at, circle, darker, ellipse, lighter, mix, path, rect, repeat, stroke, svg, tile, vertical } from "../drawing/svg.ts";
import { beach, cityNight, flowers, kites, lake, mountainCamp, riceTerraces, train, windingRoad } from "../photos/nature.ts";
import { createRandom } from "../random.ts";

const PALETTES = [["#1f4e5f", "#f2c14e", "#e9e2cf"], ["#7a3b2e", "#f0b67f", "#fdf1dc"], ["#2f3e5c", "#e58f65", "#f7e7ce"], ["#31572c", "#d8c36a", "#f1f0dc"], ["#5b3a4e", "#e7a9a0", "#f9e8df"], ["#20636b", "#f29e7a", "#fbeedb"]] as const;

/** Four-petal motif from the batik tradition. */
const kawung = ({ w, h, random }: Stage): string => {
  const [base, petal, line] = random.pick(PALETTES);
  const leaf = ellipse(0, -30, 17, 27, petal) + ellipse(0, -30, 7, 15, base);
  return tile("k", 124, 124, rect(0, 0, 124, 124, base) + [0, 90, 180, 270].map((a) => at(62, 62, leaf, 1, a)).join("") + circle(62, 62, 6, line) + [[0, 0], [124, 0], [0, 124], [124, 124]].map(([x, y]) => at(x, y, rect(-11, -11, 22, 22, line, 3), 1, 45)).join(""), "rotate(45)") + rect(0, 0, w, h, "url(#k)");
};
/** Layered rain clouds, as on cloth from Cirebon. */
const rainClouds = ({ w, h, random }: Stage): string => {
  const [base, accent, light] = random.pick(PALETTES);
  const layer = (size: number, fill: string) => path("M-150 60C-210 60 -214 -8 -156 -16C-160 -70 -92 -92 -62 -54C-40 -116 58 -112 66 -50C112 -84 172 -46 152 -2C206 6 204 60 150 60Z", fill, `transform="scale(${size})"`);
  const cloud = [1.1, 0.88, 0.67, 0.46, 0.26].map((size, i) => layer(size, mix(accent, i % 2 ? base : light, i % 2 ? 0.35 : i * 0.2))).join("");
  return rect(0, 0, w, h, base) + repeat(4, (row) => repeat(5, (i) => at(i * 290 + (row % 2) * 145 - 40, 40 + row * 128, cloud, 0.82)));
};
const wovenBands = ({ w, h, random }: Stage): string => {
  const [base, accent, light] = random.pick(PALETTES);
  const rows = [
    () => repeat(21, (i) => path(`M${i * 60 - 30} 90L${i * 60} 0L${i * 60 + 30} 90Z`, i % 2 ? accent : light)),
    () => repeat(16, (i) => at(i * 80, 45, rect(-28, -28, 56, 56, accent) + rect(-15, -15, 30, 30, base) + rect(-6, -6, 12, 12, light), 1, 45)),
    () => repeat(3, (i) => stroke(`M-20 ${22 + i * 22}${repeat(21, (k) => `l30 ${k % 2 ? -16 : 16}l30 ${k % 2 ? 16 : -16}`)}`, i === 1 ? light : accent, 8)),
  ];
  return rect(0, 0, w, h, base) + repeat(5, (i) => at(0, i * 92, rect(0, 0, w, 90, i % 2 ? darker(base, 0.22) : base) + rows[(i + Math.floor(w / 1200)) % 3]() + rect(0, 88, w, 5, light)));
};
const bigLeaves = ({ w, h, random }: Stage): string => {
  const shades = ["#1f5b4b", "#2f7d5b", "#4f9a72", "#8bbf7a"];
  const leaf = (fill: string) => path("M0 0C-90 -70 -84 -220 0 -300C84 -220 90 -70 0 0Z", fill) + stroke("M0 -8L0 -270M0 -80L-46 -128M0 -80L46 -128M0 -140L-46 -190M0 -140L46 -190M0 -200L-28 -236M0 -200L28 -236", lighter(fill, 0.28), 5);
  return vertical("leafy", ["#f7ecd2", "#dfeedd"]) + rect(0, 0, w, h, "url(#leafy)") + circle(w * random.between(0.35, 0.65), h * 0.42, 120, "#f6c768")
    + repeat(9, (i) => at(i * 70 - 30, h + 40, leaf(shades[i % 4]), random.between(0.8, 1.25), i * 12 - 44)) + repeat(9, (i) => at(w - i * 70 + 30, h + 40, leaf(shades[(i + 1) % 4]), random.between(0.8, 1.25), 44 - i * 12));
};
const softShapes = ({ w, h, random }: Stage): string => {
  const colors = random.pick([["#fbe3c0", "#f2a07b", "#e2705e", "#3f6f7a"], ["#dfeee8", "#8fc7b5", "#f2c879", "#2f6f73"], ["#ece3f3", "#b9a2d3", "#f3a6a0", "#54497c"]]);
  return rect(0, 0, w, h, colors[0]) + path(`M0 ${h * 0.62}C200 ${h * 0.3} 380 ${h * 0.8} 620 ${h * 0.58}S1000 ${h * 0.3} ${w} ${h * 0.6}V${h}H0Z`, colors[1]) + path(`M0 ${h * 0.84}C260 ${h * 0.56} 460 ${h} 720 ${h * 0.78}S1060 ${h * 0.62} ${w} ${h * 0.84}V${h}H0Z`, colors[2]) + circle(w * random.between(0.62, 0.84), h * 0.3, 84, colors[2]) + circle(w * random.between(0.1, 0.4), h * 0.24, 46, colors[3])
    + repeat(5, (i) => stroke(`M${w * 0.42 + i * 34} ${h * 0.12}v${54 + (i % 3) * 24}`, colors[3], 10, 'opacity=".6"'));
};

/** Order matters: it is part of every seed. */
const SCENES: ((stage: Stage) => string)[] = [riceTerraces, kawung, beach, mountainCamp, rainClouds, lake, softShapes, windingRoad, cityNight, bigLeaves, train, wovenBands, kites, flowers];

/** Wide picture for the top of a profile: a landscape or a pattern. */
export const drawCover = (seed: number): string => {
  const random = createRandom(`cover:${seed}`);
  const mood = random.pick([MOODS.day, MOODS.dawn, MOODS.golden, MOODS.dusk, MOODS.misty]);
  return svg(1200, 450, SCENES[seed % SCENES.length]({ w: 1200, h: 450, random, mood }));
};
