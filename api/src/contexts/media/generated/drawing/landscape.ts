import type { Random } from "../random.ts";
import { at, circle, curveThrough, darker, ellipse, glow, lighter, mirrored, mix, part, path, polygon, rect, repeat, stroke, vertical } from "./svg.ts";

/** The light of a scene. Every outdoor drawing takes its colors from one of these. */
export interface Mood {
  sky: string[];
  sun: string;
  cloud: string;
  far: string;
  mid: string;
  near: string;
  deep: string;
  water: string;
  sand: string;
}
export const MOODS = {
  day: { sky: ["#6fbfe3", "#bfe5ee", "#eef8ec"], sun: "#fff6cf", cloud: "#ffffff", far: "#9dc6cf", mid: "#74b08c", near: "#3f8d5d", deep: "#22604a", water: "#48abc0", sand: "#f3dfb1" },
  dawn: { sky: ["#8cb2cf", "#f4c9b0", "#fdeccb"], sun: "#fff3d6", cloud: "#fff4ea", far: "#b7a5b8", mid: "#8297a0", near: "#4f7f6d", deep: "#2c5650", water: "#8fb8c6", sand: "#efd3b0" },
  golden: { sky: ["#ef8f55", "#f9bd72", "#fde9b5"], sun: "#fff4cd", cloud: "#ffe2b8", far: "#d39569", mid: "#9d8550", near: "#5c7a3a", deep: "#36552f", water: "#e0a066", sand: "#efc68c" },
  dusk: { sky: ["#3f3d73", "#b85f80", "#f6b27c"], sun: "#ffe3b0", cloud: "#dd8c93", far: "#7d5a88", mid: "#57477a", near: "#3a3866", deep: "#25254a", water: "#6f6499", sand: "#b98a86" },
  misty: { sky: ["#b9d2d2", "#dfe9e1", "#f7f3e6"], sun: "#fffaf0", cloud: "#ffffff", far: "#afc7c5", mid: "#80a8a0", near: "#4c8276", deep: "#2a5e55", water: "#a4c4c3", sand: "#e4d9bf" },
} satisfies Record<string, Mood>;

/** What a scene needs to draw itself at any size. */
export interface Stage {
  w: number;
  h: number;
  random: Random;
  mood: Mood;
}

export const sky = ({ w, h, mood }: Stage): string => vertical("sky", mood.sky) + rect(0, 0, w, h, "url(#sky)");
export const sun = ({ mood }: Stage, x: number, y: number, radius: number): string =>
  glow("sun", mood.sun, 0.75) + circle(x, y, radius * 3.4, "url(#sun)") + circle(x, y, radius, mood.sun);

const cloudShape = "M-92 22a24 24 0 0 1 6-47a38 38 0 0 1 64-20a50 50 0 0 1 84 16a30 30 0 0 1 34 51Z";
export const cloud = (x: number, y: number, size: number, color: string, opacity = 0.85): string => at(x, y, path(cloudShape, color, `opacity="${opacity}"`), size);
export const clouds = ({ w, h, random, mood }: Stage, count: number): string =>
  repeat(count, (i) => cloud(((i + random.between(0.2, 0.8)) / count) * w, h * random.between(0.07, 0.26), random.between(0.6, 1.25), mood.cloud, random.pick([0.5, 0.7, 0.85])));
export const birds = (x: number, y: number, color: string): string =>
  [[0, 0, 1], [46, -20, 0.8], [80, 10, 0.7]].map(([dx, dy, s]) => at(x + dx, y + dy, stroke("M-16 -5Q-7 -10 0 0Q7 -10 16 -5", color, 3), s)).join("");

/** A rolling hill line that is filled down to the bottom. */
export const hills = ({ w, h, random }: Stage, y: number, height: number, fill: string, bumps = 4): string => {
  const points = Array.from({ length: bumps + 1 }, (_, i) => [(i / bumps) * w, y + (i % 2 ? -1 : 1) * height * random.between(0.25, 0.6)] as const);
  return path(`M0 ${h}L0 ${Math.round(points[0][1])}${curveThrough(points)}L${w} ${h}Z`, fill);
};
/** A cone with hollow slopes, like the volcanoes of Java. The right side is in the shade. */
export const volcano = (x: number, base: number, half: number, height: number, color: string): string => {
  const top = base - height;
  const slope = (side: number) => `Q${x + side * half * 0.3} ${base - height * 0.34} ${x + side * half * 0.09} ${top}`;
  return path(`M${x - half} ${base}${slope(-1)}L${x - half * 0.03} ${top + height * 0.05}L${x + half * 0.09} ${top}Q${x + half * 0.3} ${base - height * 0.34} ${x + half} ${base}Z`, color)
    + path(`M${x + half * 0.09} ${top}Q${x + half * 0.3} ${base - height * 0.34} ${x + half} ${base}L${x + half * 0.2} ${base}Q${x + half * 0.16} ${base - height * 0.4} ${x} ${top + height * 0.06}Z`, darker(color, 0.3), 'opacity=".35"')
    + path(`M${x - half * 0.09} ${top}Q${x - half * 0.16} ${base - height * 0.7} ${x - half * 0.12} ${base - height * 0.55}Q${x - half * 0.04} ${base - height * 0.72} ${x - half * 0.03} ${top + height * 0.05}Z`, lighter(color, 0.4), 'opacity=".5"');
};
export const mist = ({ w }: Stage, y: number, height: number, opacity = 0.55): string =>
  vertical(`mist${Math.round(y)}`, ["#ffffff", "#ffffff"]).replace('stop-color="#ffffff"/>', 'stop-color="#ffffff" stop-opacity="0"/>')
  + rect(0, y, w, height, `url(#mist${Math.round(y)})`, 0, `opacity="${opacity}"`);

const frond = "M0 0C30 -46 92 -50 138 6C96 -16 52 -14 0 0Z";
/** Coconut palm; `lean` moves the crown sideways. */
export const palm = (x: number, base: number, height: number, lean: number, leaf: string, trunk = "#7a5a44"): string => {
  const [tx, ty] = [x + lean, base - height];
  const size = height / 330;
  const crown = [[8, 1], [-38, 1], [48, 1]].map(([angle, s]) => at(0, 0, path(frond, leaf), s, angle)).join("")
    + [[4, 1], [-44, 1.05], [44, 0.95]].map(([angle, s]) => mirrored(0, 0, at(0, 0, path(frond, lighter(leaf, 0.12)), s, angle))).join("")
    + circle(-8, 8, 11, "#8a5a36") + circle(9, 10, 11, "#a06c42");
  return stroke(`M${x} ${base}Q${x + lean * 0.15} ${base - height * 0.55} ${tx} ${ty}`, trunk, 15 * size) + at(tx, ty, part(crown), size);
};
export const tree = (x: number, base: number, size: number, fill: string): string => at(x, base, part(
  path("M-8 0L-5 -80L6 -80L9 0Z", "#6d5142") + circle(-34, -108, 42, darker(fill, 0.12)) + circle(36, -112, 40, darker(fill, 0.12))
  + circle(0, -142, 52, fill) + circle(-16, -156, 24, lighter(fill, 0.18))), size);
export const pine = (x: number, base: number, size: number, fill: string): string => at(x, base, part(
  rect(-6, -26, 12, 26, "#5b4438") + polygon([[-52, -22], [0, -112], [52, -22]], darker(fill, 0.12)) + polygon([[-42, -72], [0, -158], [42, -72]], fill) + polygon([[-30, -122], [0, -200], [30, -122]], lighter(fill, 0.12))), size);
export const bush = (x: number, base: number, size: number, fill: string): string => at(x, base, part(
  path("M-70 0a30 30 0 0 1 22 -46a38 38 0 0 1 66 -14a34 34 0 0 1 50 60Z", fill) + circle(-14, -36, 16, lighter(fill, 0.14))), size);

/** House with the hipped roof seen all over the archipelago. */
export const house = (x: number, base: number, width: number, wall: string, roof: string): string => at(x, base,
  rect(-100, -100, 200, 100, wall) + rect(40, -100, 60, 100, darker(wall, 0.25), 0, 'opacity=".25"')
  + polygon([[-126, -96], [-66, -168], [66, -168], [126, -96]], roof) + polygon([[66, -168], [126, -96], [30, -96]], darker(roof, 0.2)) + rect(-126, -98, 252, 7, darker(roof, 0.35))
  + rect(-22, -70, 42, 70, "#6b4a3a", 3) + circle(12, -34, 3, "#e9c46a")
  + [-78, 46].map((wx) => at(wx, -70, part(rect(0, 0, 36, 36, "#fdf3dc", 3) + rect(4, 4, 28, 28, "#8cc3cf", 2) + rect(16, 4, 4, 28, "#fdf3dc")))).join(""), width / 200);

export interface Figure {
  shirt: string;
  pants: string;
  skin: string;
  /** Hair, or the color of a hijab when `veiled`. */
  hair: string;
  veiled?: boolean;
  armsUp?: boolean;
}
/** Small person, 200 units tall at size 1. */
export const person = (x: number, base: number, size: number, f: Figure): string => at(x, base,
  part(rect(-20, -84, 18, 80, f.pants, 7) + rect(3, -84, 18, 80, darker(f.pants, 0.15), 7) + ellipse(-13, -4, 14, 6, "#33303c") + ellipse(14, -4, 14, 6, "#33303c"))
  + part(stroke(f.armsUp ? "M-24 -132L-46 -182M25 -132L48 -184" : "M-26 -130L-36 -84M27 -130L37 -84", f.skin, 11))
  + path("M-28 -76L-28 -124Q-28 -146 -8 -146L10 -146Q30 -146 30 -124L30 -76Z", f.shirt)
  + (f.veiled
    ? path("M-26 -128Q-30 -204 1 -204Q32 -204 28 -128Q0 -112 -26 -128Z", f.hair) + ellipse(1, -174, 15, 18, f.skin)
    : rect(-6, -156, 14, 14, darker(f.skin, 0.12)) + circle(1, -172, 21, f.skin) + path("M-21 -172Q-22 -198 1 -198Q24 -198 23 -172Q14 -186 -4 -184Q-16 -184 -21 -172Z", f.hair)), size);
export const SKIN = ["#f1c9a5", "#e3b08a", "#d49a6f", "#c08457", "#a56c46"] as const;
export const HAIR = ["#231f28", "#2e2430", "#3a2a28", "#4a3329"] as const;
export const CLOTHES = ["#e4572e", "#2f6690", "#f2a541", "#3a7d44", "#8d5a97", "#d1495b", "#1f7a8c", "#f4d58d", "#4a4e69"] as const;
export const someone = (random: Random, armsUp = false): Figure => {
  const veiled = random.chance(0.3);
  return { shirt: random.pick(CLOTHES), pants: random.pick(["#33415c", "#5c4d3c", "#3d405b", "#6b705c"]), skin: random.pick(SKIN), hair: veiled ? random.pick(CLOTHES) : random.pick(HAIR), veiled, armsUp };
};

/** Light bands on water, denser towards the viewer. */
export const ripples = ({ w, random, mood }: Stage, top: number, bottom: number, count = 14): string =>
  repeat(count, (i) => {
    const t = (i + 0.5) / count;
    const y = top + (bottom - top) * t * t;
    const width = random.between(40, 150) * (0.5 + t);
    return rect(random.between(-0.05, 0.95) * w, y, width, 2 + t * 5, lighter(mood.water, 0.45), 4, 'opacity=".55"');
  });
export const greens = (mood: Mood, i: number, count: number): string => mix(mix("#a9cc5c", mood.mid, 0.3), mix("#2f7d46", mood.deep, 0.45), i / Math.max(1, count - 1));
