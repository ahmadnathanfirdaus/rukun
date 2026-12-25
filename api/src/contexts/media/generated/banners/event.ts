import altTexts from "../alt-texts.json";
import { cloud, clouds, hills, MOODS, palm, person, sky, someone, sun, tree, type Mood, type Stage } from "../drawing/landscape.ts";
import { at, circle, darker, ellipse, glow, lighter, part, path, polygon, rect, repeat, stroke, svg, vertical } from "../drawing/svg.ts";
import { footballField, kites, mountainCamp } from "../photos/nature.ts";
import { createRandom, type Random } from "../random.ts";

const FLAGS = ["#e4572e", "#f2c14e", "#2f8f9d", "#d1495b", "#7dae4c"] as const;
const bunting = (w: number, y: number, dip: number): string => stroke(`M0 ${y}Q${w / 2} ${y + dip * 2} ${w} ${y}`, "#fffaf0", 4) + repeat(20, (i) => {
  const t = (i + 0.5) / 20;
  return at(w * t, y + dip * 4 * t * (1 - t), polygon([[-20, 0], [20, 0], [0, 38]], FLAGS[i % 5]));
});
const lights = (w: number, y: number, dip: number): string => stroke(`M0 ${y}Q${w / 2} ${y + dip * 2} ${w} ${y}`, "#3a3155", 4) + repeat(16, (i) => {
  const t = (i + 0.5) / 16;
  return at(w * t, y + dip * 4 * t * (1 - t) + 9, part(circle(0, 0, 26, "#ffd98a", 'opacity=".25"') + circle(0, 0, 8, "#ffe9b0")));
});
/** Backs of heads along the lower edge. */
const crowd = (w: number, h: number, random: Random, color: string): string => repeat(2, (row) => repeat(19, (i) => {
  const x = (i + (row ? 0.5 : 0)) * (w / 18);
  const y = h - 34 + row * 26 + random.int(-10, 8);
  return circle(x, y, 23, row ? darker(color, 0.35) : color) + ellipse(x, y + 52, 40, 36, row ? darker(color, 0.35) : color);
}));
const nightSky = (w: number, h: number, random: Random, colors: string[]): string => vertical("sky", colors) + rect(0, 0, w, h, "url(#sky)") + repeat(26, () => circle(random.next() * w, random.next() * h * 0.5, random.between(1.2, 2.8), "#ffffff", 'opacity=".75"'));
const people = (random: Random, count: number, from: number, to: number, base: number, size: number, armsUp = false): string =>
  repeat(count, (i) => person(from + ((to - from) * (i + 0.5)) / count, base + (i % 2) * 8, size * random.between(0.92, 1.06), someone(random, armsUp)));
const stall = (x: number, base: number, color: string, goods: string): string => at(x, base,
  rect(-104, -170, 10, 170, "#7f5236") + rect(94, -170, 10, 170, "#7f5236") + rect(-94, -160, 188, 100, "#fbe6bd") + rect(-112, -66, 224, 66, "#b97a4b") + rect(-112, -72, 224, 13, "#dfa977") + repeat(5, (i) => circle(-76 + i * 38, -80, 16, i % 2 ? goods : lighter(goods, 0.3)))
  + repeat(6, (i) => path(`M${-120 + i * 40} -214H${-80 + i * 40}V-166a20 18 0 0 1 -40 0Z`, i % 2 ? "#fff3dc" : color)) + polygon([[-120, -212], [-94, -246], [94, -246], [120, -212]], darker(color, 0.12)));

const concert = ({ w, h, random }: Stage): string => {
  const [beam, dark] = random.pick([["#f2c14e", "#2b2150"], ["#ef8fa4", "#1f2a55"], ["#7fd1c7", "#33204a"]]);
  return nightSky(w, h, random, ["#191538", dark, "#8a4a86"]) + rect(w * 0.18, 60, w * 0.64, 300, darker(dark, 0.3), 8) + repeat(5, (i) => polygon([[w * (0.26 + i * 0.12), 70], [w * (0.26 + i * 0.12) - 90 + i * 14, 380], [w * (0.26 + i * 0.12) + 60 + i * 14, 380]], i % 2 ? beam : "#ffffff", 'opacity=".2"'))
    + rect(w * 0.16, 44, w * 0.68, 26, "#4a4270", 5) + repeat(9, (i) => circle(w * (0.2 + i * 0.075), 72, 11, i % 2 ? beam : "#fff6dc")) + rect(w * 0.18, 312, w * 0.64, 60, "#5c4a86") + rect(w * 0.18, 312, w * 0.64, 9, lighter(beam, 0.2))
    + [[-0.24, 0], [0.24, 0]].map(([dx]) => at(w * (0.5 + dx), 314, rect(-46, -150, 92, 150, "#26213d", 8) + circle(0, -106, 28, "#4a4270") + circle(0, -44, 34, "#4a4270") + circle(0, -44, 14, "#26213d"))).join("")
    + person(w * 0.42, 316, 0.86, someone(random)) + person(w * 0.5, 316, 0.95, someone(random, true)) + person(w * 0.58, 316, 0.86, someone(random)) + stroke(`M${w * 0.535} 316L${w * 0.535} 190`, "#c4c6d0", 5) + circle(w * 0.535, 186, 9, "#c4c6d0")
    + at(w * 0.42, 236, ellipse(16, 0, 32, 22, "#d9772b") + rect(30, -12, 62, 9, "#7f5236", 3), 1, -14) + repeat(6, (i) => stroke(`M${w * (0.09 + i * 0.165)} ${h}q${random.int(-20, 20)} -50 ${random.int(-16, 16)} -${random.int(80, 106)}`, "#1c1733", 15)) + crowd(w, h, random, "#241d42");
};
const nightMarket = ({ w, h, random }: Stage): string =>
  nightSky(w, h, random, ["#22204f", "#7a4a80", "#f2a06f"]) + repeat(9, (i) => rect(i * 140 - 20, 180 - (i % 3) * 40, 124, 220, "#4a3a72", 4)) + rect(0, 370, w, 80, "#5b4a68") + rect(0, 370, w, 8, "#7d6a86")
  + [["#e4572e", "#f2a541"], ["#2f8f9d", "#d1495b"], ["#e9a23b", "#7dae4c"], ["#8d5a97", "#f2c14e"]].map(([c, goods], i) => stall(w * (0.14 + i * 0.24), 386, c, goods)).join("") + lights(w, 40, 40) + lights(w, 96, 26) + people(random, 6, 40, w - 40, 436, 0.62);
const funRun = (s: Stage): string => {
  const { w, random, mood } = s;
  return sky(s) + sun(s, w * 0.16, 100, 38) + clouds(s, 4) + hills(s, 240, 50, mood.far, 5) + repeat(9, (i) => rect(i * 150 - 30, 180 + (i % 3) * 24, 96, 200, lighter(mood.mid, 0.35), 4)) + repeat(10, (i) => tree(i * 130 + 20, 330, 0.72, i % 2 ? mood.near : mood.deep)) + rect(0, 326, w, 124, "#6d6b7d") + rect(0, 326, w, 9, "#e9dcc4") + repeat(8, (i) => rect(i * 170 + 20, 420, 90, 8, "#fff3dc", 3))
    + at(w * 0.76, 334, rect(-150, -240, 22, 244, "#e4572e", 5) + rect(128, -240, 22, 244, "#e4572e", 5) + rect(-164, -262, 328, 66, "#e4572e", 10) + repeat(12, (i) => rect(-150 + i * 25, -254 + (i % 2) * 25, 25, 25, "#fffaf0"))) + repeat(6, (i) => {
      const f = someone(random);
      const x = w * (0.1 + i * 0.125);
      return at(x, 418 - (i % 2) * 34, stroke("M-6 -70L-34 -40L-62 -46M6 -70L30 -34L22 0", f.pants, 15) + path("M-22 -66L-14 -132Q0 -144 18 -132L22 -66Z", f.shirt) + rect(-10, -116, 24, 20, "#fffaf0", 3) + stroke("M14 -124L42 -104L58 -124M-12 -124L-34 -98L-18 -80", f.skin, 10) + circle(8, -162, 20, f.skin) + (f.veiled ? path("M-18 -140C-30 -196 36 -200 26 -170C10 -182 -2 -166 6 -142Z", f.hair) : path("M-13 -162C-16 -190 30 -192 27 -168C14 -178 -4 -176 -13 -162Z", f.hair)), 0.82);
    }) + bunting(w, 14, 26);
};
const workshop = ({ w, h, random }: Stage): string => {
  const wall = random.pick(["#f4d9bd", "#cfe4dd", "#dcd7ec"]);
  const accent = random.pick(["#2f8f9d", "#e4572e", "#8d5a97"]);
  return rect(0, 0, w, h, wall) + repeat(3, (i) => rect(60 + i * 90 + (i === 2 ? 0 : 0), 50 + (i % 2) * 40, 70, 90, FLAGS[i], 4) + rect(74 + i * 90, 66 + (i % 2) * 40, 42, 44, "#fffaf0", 3)) + rect(w * 0.34, 40, w * 0.32, 190, "#fffaf0", 10, `stroke="${accent}" stroke-width="10"`) + stroke(`M${w * 0.38} 84H${w * 0.5}M${w * 0.38} 112H${w * 0.47}M${w * 0.38} 140H${w * 0.49}`, "#c9bfae", 9) + circle(w * 0.59, 120, 44, lighter(accent, 0.4)) + path(`M${w * 0.59} 120V76A44 44 0 0 1 ${w * 0.59 + 44} 120Z`, accent)
    + rect(0, 330, w, 120, "#c99a72") + rect(0, 322, w, 12, "#fffaf0") + person(w * 0.7, 340, 1.05, someone(random)) + bunting(w, 0, 18)
    + repeat(3, (i) => at(w * (0.17 + i * 0.33), 0, people(random, 3, -140, 140, 404, 0.98) + rect(-170, 348, 340, 22, "#e9c08c", 8) + rect(-158, 370, 316, 90, "#b97a4b") + rect(-118, 328, 70, 20, FLAGS[i], 3) + at(30, 348, rect(-40, -46, 80, 46, "#3a3745", 5) + rect(-54, -4, 108, 7, "#c4c6d0", 3)) + rect(104, 318, 26, 30, "#fffaf0", 5)));
};
const openAirCinema = ({ w, h, random }: Stage): string =>
  nightSky(w, h, random, ["#131a40", "#33407a", "#7b6aa6"]) + repeat(5, (i) => palm(i * 300 - 10, 380, 250 + (i % 2) * 40, i % 2 ? 24 : -24, "#1b2c4a", "#1b2440")) + rect(0, 350, w, 100, "#26345a") + glow("screen", "#fff2cf", 0.5) + ellipse(w / 2, 180, 460, 230, "url(#screen)") + rect(w * 0.3 - 12, 50, w * 0.4 + 24, 254, "#1b1a30", 10)
  + rect(w * 0.3, 62, w * 0.4, 230, "#f7c98b") + circle(w * 0.6, 130, 34, "#fff4d6") + path(`M${w * 0.3} 250Q${w * 0.4} 170 ${w * 0.5} 232T${w * 0.7} 210V292H${w * 0.3}Z`, "#c8655a") + path(`M${w * 0.3} 276Q${w * 0.44} 220 ${w * 0.56} 268T${w * 0.7} 256V292H${w * 0.3}Z`, "#5b3a5e") + person(w * 0.44, 280, 0.5, { shirt: "#fffaf0", pants: "#2b2a3a", skin: "#c08457", hair: "#231f28" }) + person(w * 0.48, 282, 0.5, { shirt: "#e4572e", pants: "#2b2a3a", skin: "#d49a6f", hair: "#2f8f9d", veiled: true })
  + rect(w * 0.33, 304, 12, 60, "#1b1a30") + rect(w * 0.66, 304, 12, 60, "#1b1a30") + lights(w, 24, 20) + crowd(w, h, random, "#1a2342");
const lanterns = ({ w, h, random }: Stage): string => {
  const lantern = (color: string) => part(circle(0, 0, 62, color, 'opacity=".22"') + rect(-13, -45, 26, 10, "#6b3e2e", 3) + ellipse(0, 0, 36, 38, color) + ellipse(0, 0, 17, 38, lighter(color, 0.3)) + rect(-13, 35, 26, 9, "#6b3e2e", 3) + stroke("M-6 46L-6 72M0 46L0 80M6 46L6 72", "#f2c14e", 3));
  return nightSky(w, h, random, ["#1a1745", "#5a3672", "#e07f6a"]) + repeat(8, (i) => at(i * 165 + 20, 392, rect(-60, -150 - (i % 3) * 24, 120, 180, "#3a2a5c") + polygon([[-80, -146 - (i % 3) * 24], [0, -206 - (i % 3) * 24], [80, -146 - (i % 3) * 24]], "#2a1f47") + rect(-34, -110, 26, 34, "#ffcf7d", 3) + rect(10, -110, 26, 34, "#ffcf7d", 3)))
    + repeat(3, (row) => stroke(`M0 ${20 + row * 34}Q${w / 2} ${110 + row * 50} ${w} ${20 + row * 34}`, "#2a1f47", 4) + repeat(6 - row, (i) => {
      const t = (i + 0.5) / (6 - row);
      return at(w * t, 20 + row * 34 + (45 + row * 8) * 4 * t * (1 - t) * 0.5 + 44, lantern(["#e4572e", "#f2a541", "#d1495b"][(i + row) % 3]), 0.82 + row * 0.12);
    })) + rect(0, 384, w, 66, "#40305c") + people(random, 9, 30, w - 30, 440, 0.66);
};
const treePlanting = (s: Stage): string => {
  const { w, random, mood } = s;
  return sky(s) + sun(s, w * 0.84, 96, 40) + clouds(s, 4) + hills(s, 210, 60, mood.far, 4) + hills(s, 270, 40, mood.mid, 5) + repeat(11, (i) => tree(i * 118, 312, 0.62 + (i % 3) * 0.14, i % 2 ? mood.near : mood.deep)) + hills(s, 330, 18, lighter(mood.near, 0.15), 4)
    + repeat(7, (i) => at(90 + i * 172, 424, ellipse(0, 0, 46, 11, "#8a5f42") + stroke("M0 -2L0 -54", "#6b4c3b", 6) + part(path("M0 -40C-34 -44 -40 -74 -30 -88C-8 -84 2 -62 0 -40ZM0 -50C34 -54 42 -84 32 -98C8 -94 -2 -72 0 -50Z", "#6db05a")))) + people(random, 6, 110, w - 60, 420, 0.86) + at(w * 0.5, 432, path("M-34 -44L26 -44L20 0L-28 0Z", "#2f8f9d") + stroke("M26 -14L56 -46", "#2f8f9d", 9)) + bunting(w, 8, 20);
};
const reunion = (s: Stage): string => {
  const { w, random, mood } = s;
  return sky(s) + clouds(s, 4) + hills(s, 250, 50, mood.mid, 5) + repeat(6, (i) => tree(i * 230 + 20, 330, 1, i % 2 ? mood.near : mood.deep)) + rect(0, 326, w, 124, lighter(mood.near, 0.2)) + [[0.05, 170, 0], [0.09, 120, 1], [0.92, 130, 2], [0.96, 180, 3]].map(([x, y, i]) => stroke(`M${w * x} ${y}q10 90 0 200`, "#fffaf0", 3) + ellipse(w * x, y, 34, 42, FLAGS[i]) + ellipse(w * x - 11, y - 14, 7, 11, "#ffffff", 'opacity=".5"')).join("")
    + people(random, 8, w * 0.14, w * 0.86, 380, 1.02) + rect(w * 0.2, 356, w * 0.6, 20, "#fffaf0", 6) + rect(w * 0.21, 374, w * 0.58, 60, "#e9826c") + repeat(18, (i) => circle(w * 0.225 + i * w * 0.0325, 376, 15, "#fffaf0")) + repeat(5, (i) => at(w * (0.27 + i * 0.115), 356, i % 2 ? rect(-13, -36, 26, 36, FLAGS[i], 5) + rect(20, -30, 22, 30, FLAGS[(i + 2) % 5], 5) : ellipse(0, -3, 48, 8, "#d9c7ac") + (i === 2 ? path("M-34 -6L0 -62L34 -6Z", "#f3ba45") : path("M-34 -6A34 26 0 0 1 34 -6Z", FLAGS[(i + 3) % 5])))) + bunting(w, 10, 34);
};
const withBunting = (scene: (s: Stage) => string) => (s: Stage): string => scene(s) + bunting(s.w, 6, 22);
const kiteSky = (s: Stage): string => kites(s) + cloud(s.w * 0.5, s.h * 0.12, 0.8, s.mood.cloud);

/** Order matters: it is part of every seed. Add new scenes at the end. */
const SCENES = {
  concert: { draw: concert },
  market: { draw: nightMarket },
  run: { draw: funRun },
  workshop: { draw: workshop },
  cinema: { draw: openAirCinema },
  tournament: { draw: withBunting(footballField) },
  kites: { draw: kiteSky },
  lanterns: { draw: lanterns },
  planting: { draw: treePlanting },
  camping: { draw: mountainCamp },
  reunion: { draw: reunion },
} satisfies Record<string, { draw: (stage: Stage) => string }>;
export type EventScene = keyof typeof SCENES;
export const EVENT_SCENES = Object.keys(SCENES) as EventScene[];
export const eventSeed = (scene: EventScene, variant: number): number => variant * EVENT_SCENES.length + EVENT_SCENES.indexOf(scene);
export const describeEvent = (seed: number): { scene: EventScene; alt: string } => {
  const scene = EVENT_SCENES[seed % EVENT_SCENES.length];
  return { scene, alt: altTexts.events[scene] };
};
export const drawEvent = (seed: number): string => {
  const random = createRandom(`event:${seed}`);
  const mood: Mood = random.pick([MOODS.day, MOODS.dawn, MOODS.golden]);
  return svg(1200, 450, SCENES[EVENT_SCENES[seed % EVENT_SCENES.length]].draw({ w: 1200, h: 450, random, mood }));
};
