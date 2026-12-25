import type { Random } from "../random.ts";
import { HAIR, SKIN, type Stage } from "../drawing/landscape.ts";
import { at, circle, clipped, darker, ellipse, lighter, mix, part, path, polygon, rect, repeat, stroke, tile, vertical } from "../drawing/svg.ts";

const TABLES = ["#c98d5a", "#b97a4b", "#d7a673", "#8f5f41"] as const;
const CLOTHS = [["#2f8f9d", "#e8f3ee"], ["#d1495b", "#fdeee2"], ["#e9a23b", "#fff6df"], ["#3a7d44", "#eef5e2"]] as const;

const woodTable = ({ w, h, random }: Stage, color: string = random.pick(TABLES)): string => {
  const plank = h / 5;
  return rect(0, 0, w, h, color) + repeat(5, (i) => rect(0, i * plank, w, plank - 4, i % 2 ? lighter(color, 0.07) : color) + rect(0, (i + 1) * plank - 5, w, 5, darker(color, 0.22))
    + stroke(`M${random.int(0, 300)} ${Math.round((i + 0.4) * plank)}q160 -14 320 0t${random.int(260, 460)} 4`, darker(color, 0.12), 4, 'opacity=".6"'));
};
const checkedCloth = ({ w, h, random }: Stage): string => {
  const [strong, soft] = random.pick(CLOTHS);
  return tile("cloth", 120, 120, rect(0, 0, 120, 120, soft) + rect(0, 0, 60, 120, strong, 0, 'opacity=".28"') + rect(0, 0, 120, 60, strong, 0, 'opacity=".28"'), "rotate(18)") + rect(0, 0, w, h, "url(#cloth)");
};
const surface = (s: Stage): string => (s.random.chance(0.5) ? woodTable(s) : checkedCloth(s));
const shadow = (x: number, y: number, radius: number): string => circle(x + radius * 0.07, y + radius * 0.1, radius * 1.02, "#1d1a2e", 'opacity=".22"');
const plate = (x: number, y: number, radius: number, rim: string): string => shadow(x, y, radius) + circle(x, y, radius, rim) + circle(x, y, radius * 0.93, "#fffaf0") + circle(x, y, radius * 0.7, "#f1e9da");
const leafPlate = (x: number, y: number, radius: number): string => shadow(x, y, radius) + circle(x, y, radius, "#b98a55") + at(x, y, circle(0, 0, radius * 0.93, "none", `stroke="#94693f" stroke-width="${Math.round(radius * 0.13)}" stroke-dasharray="3 22" stroke-linecap="butt"`)) + circle(x, y, radius * 0.86, "#3f8d5d") + stroke(`M${x - radius * 0.8} ${y}L${x + radius * 0.8} ${y}`, "#6fb06c", 6) + repeat(6, (i) => stroke(`M${Math.round(x + (i - 2.5) * radius * 0.24)} ${y}l${Math.round(radius * 0.1)} ${Math.round(-radius * 0.55)}m${Math.round(-radius * 0.1)} ${Math.round(radius * 0.55)}l${Math.round(radius * 0.1)} ${Math.round(radius * 0.55)}`, "#357a50", 4));

const SIDES: ((random: Random) => string)[] = [
  // Fried chicken
  () => path("M-60 10C-70 -40 -20 -62 20 -40C46 -26 50 6 26 24C-4 46 -48 44 -60 10Z", "#b5672c") + path("M-46 0C-46 -32 -8 -44 16 -28C4 -18 -30 -10 -46 0Z", "#d98f48") + stroke("M34 10L70 36", "#f5e6cc", 15) + circle(74, 34, 10, "#f5e6cc") + circle(68, 44, 9, "#f5e6cc"),
  // Fried tofu and tempeh
  () => [[-34, -20, 12], [22, -28, -18], [-16, 26, -8], [38, 22, 24]].map(([x, y, a]) => at(x, y, rect(-26, -20, 52, 40, "#d99a4e", 7) + rect(-20, -15, 40, 28, "#efc178", 5) + circle(-6, -4, 4, "#d99a4e") + circle(8, 4, 4, "#d99a4e"), 1, a)).join(""),
  // Sambal in a stone bowl
  (random) => circle(0, 0, 62, "#5d5a66") + circle(0, 0, 50, "#474450") + circle(0, 0, 44, "#c7362f") + repeat(8, () => circle(random.between(-28, 28), random.between(-28, 28), random.between(3, 6), random.pick(["#f07a4a", "#f7c66b", "#8e1f22"]))) + stroke("M20 -22L78 -70", "#6f6c7a", 20),
  // Greens
  (random) => repeat(8, (i) => at(Math.cos(i * 2.2) * 28, Math.sin(i * 2.2) * 28, path("M0 -30C22 -20 22 18 0 30C-22 18 -22 -20 0 -30Z", ["#3a7d44", "#5a9e4b", "#7dbb5b"][i % 3]) + stroke("M0 -20L0 22", "#a9d68a", 2), 1, i * 47)) + circle(-14, 10, 9, "#e4572e") + circle(18, -14, 8, "#e4572e"),
  // Boiled eggs
  () => [[-26, -14, -20], [24, -20, 14], [4, 28, 80]].map(([x, y, a]) => at(x, y, ellipse(0, 0, 32, 25, "#fffdf6") + circle(3, 0, 13, "#f2a541"), 1, a)).join(""),
  // Satay
  () => repeat(4, (i) => at(0, -39 + i * 26, stroke("M-84 0L84 0", "#e2c08c", 5) + repeat(4, (k) => rect(-56 + k * 30, -10, 27, 21, k % 2 ? "#8f4a24" : "#a85c2e", 8)), 1, -8)) + ellipse(6, 6, 46, 14, "#c98d3f", 'opacity=".75"'),
  // Prawn crackers
  () => [[-26, -22], [28, -18], [0, 26]].map(([x, y]) => circle(x, y, 34, "#fbe6bd") + circle(x, y, 24, "#fdf3da") + stroke(`M${x - 16} ${y - 6}q8 -12 16 0t16 0M${x - 14} ${y + 10}q8 -10 14 0t14 0`, "#efcf94", 4)).join(""),
];

const drink = (x: number, y: number, random: Random): string => {
  const color = random.pick(["#d9772b", "#f3b53f", "#a9cf5a", "#e8788a"]);
  return shadow(x, y, 62) + circle(x, y, 62, "#dff0f1") + circle(x, y, 53, color) + circle(x, y, 53, "#ffffff", 'opacity=".12"') + at(x - 12, y - 10, rect(-18, -18, 34, 34, "#ffffff", 7, 'opacity=".5"'), 1, 18) + at(x + 18, y + 16, rect(-15, -15, 30, 30, "#ffffff", 6, 'opacity=".4"'), 1, -24) + stroke(`M${x + 10} ${y - 8}L${x + 62} ${y - 66}`, "#e4572e", 10);
};

/** A shared meal seen from above, with a cone of yellow rice or plain rice in the middle. */
export const meal = (s: Stage): string => {
  const { w, h, random } = s;
  const [cx, cy] = [w / 2, h / 2];
  const sides = random.shuffle(SIDES);
  const spots = w > h ? [[0.16, 0.24], [0.84, 0.25], [0.16, 0.77], [0.84, 0.78]] : [[0.24, 0.17], [0.77, 0.18], [0.23, 0.83], [0.78, 0.84]];
  const cone = random.chance(0.45);
  const [eggs, greens] = [part(SIDES[4](random)), part(SIDES[3](random))];
  const garnish = [eggs, greens, eggs, greens, eggs, greens, eggs, greens];
  const middle = cone
    ? circle(cx, cy, 116, "#e9a62f") + circle(cx - 8, cy - 8, 92, "#f3ba45") + circle(cx - 16, cy - 16, 64, "#f9cb62") + circle(cx - 24, cy - 24, 32, "#fddf8d") + circle(cx - 28, cy - 28, 13, "#3f8d5d") + garnish.map((g, i) => at(cx, cy, at(0, -164, g, 0.5), 1, i * 45)).join("")
    : ellipse(cx - 70, cy - 50, 104, 84, "#ffffff") + ellipse(cx - 78, cy - 60, 74, 56, "#fbf6ea") + repeat(5, () => ellipse(cx - 78 + random.between(-60, 60), cy - 56 + random.between(-44, 44), 9, 4, "#ece2cd")) + at(cx + 84, cy - 48, sides[4](random), 1.05) + at(cx + 60, cy + 82, sides[5](random), 1) + at(cx - 82, cy + 88, sides[6](random), 0.85);
  return surface(s) + leafPlate(cx, cy, 262) + middle + spots.map(([x, y], i) => plate(x * w, y * h, 128, random.pick(["#2f8f9d", "#d1495b", "#e9a23b", "#3a7d44"])) + at(x * w, y * h, sides[i](random), 1.15)).join("")
    + (w > h ? drink(cx + 10, 66, random) + drink(cx - 20, h - 62, random) : drink(70, cy - 20, random) + drink(w - 64, cy + 40, random));
};

const steam = (x: number, y: number, color = "#ffffff"): string => [-34, 0, 34].map((dx, i) => stroke(`M${x + dx} ${y}q-22 -34 0 -68t0 -${i === 1 ? 84 : 62}`, color, 9, 'opacity=".5"')).join("");

export const noodleBowl = (s: Stage): string => {
  const { w, h, random } = s;
  const [cx, cy] = [w * 0.5, h * 0.52];
  const rim = random.pick(["#d1495b", "#2f6690", "#2f8f9d", "#3a7d44"]);
  const meatballs = random.chance(0.6);
  const strands = repeat(9, (i) => stroke(`M${cx - 200 + i * 10} ${cy - 90 + i * 24}q70 -${40 + (i % 3) * 16} 150 0t${170 - i * 6} ${(i % 2) * 18}`, i % 2 ? "#f8dc8f" : "#f0c766", 13));
  return surface(s) + shadow(cx, cy, 330) + circle(cx, cy, 330, rim) + circle(cx, cy, 306, "#fffaf0") + circle(cx, cy, 272, "#c9803f") + circle(cx, cy, 262, "#dc9a52") + repeat(12, () => circle(cx + random.between(-190, 190), cy + random.between(-180, 180), random.between(6, 16), "#efbd78", 'opacity=".8"'))
    + clipped("bowl", `<circle cx="${cx}" cy="${cy}" r="262"/>`, strands)
    + (meatballs ? [[-90, 96, 62], [36, 120, 54], [-14, 28, 58]].map(([x, y, r]) => circle(cx + x, cy + y, r, "#8f6a58") + circle(cx + x - r * 0.2, cy + y - r * 0.24, r * 0.6, "#a98270")).join("") : at(cx - 60, cy + 90, SIDES[4](random), 1.6) + at(cx + 60, cy + 130, SIDES[1](random), 1.1))
    + at(cx + 120, cy - 30, SIDES[3](random), 1.35) + repeat(16, () => circle(cx + random.between(-150, 150), cy + random.between(-170, 60), 7, random.pick(["#7dbb5b", "#3a7d44"]))) + at(cx - 120, cy - 110, SIDES[2](random), 0.62)
    + at(w * 0.86, h * 0.5, rect(-30, -330, 14, 640, "#7c4a30", 7) + rect(6, -340, 14, 640, "#8f5a3c", 7), 1, 12) + steam(cx - 40, cy - 60);
};

const latteHeart = "M0 60C-70 14 -84 -28 -52 -52C-28 -68 -6 -54 0 -32C6 -54 28 -68 52 -52C84 -28 70 14 0 60Z";
export const coffee = (s: Stage): string => {
  const { w, h, random } = s;
  const [cx, cy] = [w * random.between(0.42, 0.52), h * 0.54];
  const cup = random.pick(["#fffaf0", "#2f8f9d", "#e4572e", "#f2c14e", "#4a4e69"]);
  const other = random.pick(["#d1495b", "#2f6690", "#3a7d44", "#8d5a97"]);
  const corner = w > h ? [w * 0.85, h * 0.26] : [w * 0.76, h * 0.17];
  return woodTable(s) + at(corner[0], corner[1], rect(-150, -190, 300, 390, "#1d1a2e", 12, 'opacity=".2" transform="translate(12 16)"') + rect(-150, -190, 300, 390, other, 12) + rect(-150, -190, 34, 390, darker(other, 0.25), 8) + rect(-70, -120, 160, 14, lighter(other, 0.6), 6) + rect(-70, -90, 110, 12, lighter(other, 0.6), 6) + circle(20, 60, 46, lighter(other, 0.3)), 1, 14)
    + shadow(cx, cy, 262) + circle(cx, cy, 262, lighter(cup, 0.35)) + circle(cx, cy, 236, lighter(cup, 0.55)) + stroke(`M${cx + 150} ${cy + 60}q110 4 104 66t-128 14`, darker(cup, 0.05), 32)
    + shadow(cx, cy, 178) + circle(cx, cy, 178, cup) + circle(cx, cy, 160, darker(cup, 0.12)) + circle(cx, cy, 152, "#7b4a2d") + circle(cx, cy, 138, "#a86f43")
    + at(cx, cy, path(latteHeart, "#f7e3c4") + at(0, 10, path(latteHeart, "#c08a59"), 0.62) + at(0, 14, path(latteHeart, "#f7e3c4"), 0.34), 1.35, random.int(-30, 30))
    + at(w * 0.16, h * 0.84, ellipse(8, 12, 104, 66, "#1d1a2e", 'opacity=".18"') + circle(-34, 0, 60, "#c98a45") + circle(-34, 0, 24, "#8f5f35") + circle(48, 6, 56, "#d99c58") + circle(48, 6, 20, "#8f5f35") + repeat(12, () => circle(random.between(-80, 90), random.between(-40, 48), 4, "#fff3da")), 1)
    + at(cx + 250, cy + 190, rect(-10, -160, 18, 240, "#d9dbe2", 9) + ellipse(-1, 100, 30, 46, "#d9dbe2") + ellipse(-4, 96, 18, 30, "#b8bcc8"), 1, 34) + repeat(3, (i) => at(w * (0.06 + i * 0.05), h * (0.14 + (i % 2) * 0.06), ellipse(0, 0, 24, 16, "#5b3522") + stroke("M-20 0Q0 -8 20 0", "#3a2014", 4), 1, i * 40));
};

const FUR = [["#e8964a", "#f8dcb4", "#c56f2c"], ["#8b8f9e", "#e9ebf0", "#666a7c"], ["#37343f", "#fff8ee", "#25222c"], ["#f7efe2", "#ffffff", "#dba566"], ["#b98d62", "#f3dfc4", "#8c6240"]] as const;
/** Sitting cat, 460 units tall, with the paws at the origin. */
export const catFigure = (random: Random): string => {
  const [fur, light, marks] = random.pick(FUR);
  const eye = random.pick(["#7dbb5b", "#f2b03d", "#6cb7c9"]);
  const face = path("M-112 -300L-104 -440L-36 -388L36 -388L104 -440L112 -300C116 -226 62 -192 0 -192C-62 -192 -116 -226 -112 -300Z", fur) + polygon([[-92, -362], [-90, -414], [-52, -384]], "#eda79c") + polygon([[92, -362], [90, -414], [52, -384]], "#eda79c")
    + path("M-14 -390L0 -330L14 -390ZM-44 -386L-30 -342L-22 -388ZM44 -386L30 -342L22 -388Z", marks) + ellipse(0, -236, 50, 36, light) + ellipse(-48, -296, 25, 28, "#fffdf4") + ellipse(48, -296, 25, 28, "#fffdf4") + circle(-48, -294, 22, eye) + circle(48, -294, 22, eye) + ellipse(-47, -294, 9, 18, "#231f28") + ellipse(47, -294, 9, 18, "#231f28") + circle(-42, -304, 6, "#ffffff") + circle(54, -304, 6, "#ffffff")
    + path("M-13 -258L13 -258L0 -244Z", "#d96f77") + stroke("M0 -244L0 -234Q-14 -220 -26 -230M0 -234Q14 -220 26 -230", "#4b3a3f", 5) + stroke("M-64 -246L-132 -258M-64 -236L-130 -230M64 -246L132 -258M64 -236L130 -230", "#ffffff", 4);
  return ellipse(10, 4, 190, 18, "#1d1a2e", 'opacity=".18"') + stroke("M96 -24C200 -10 226 -92 176 -132", fur, 40) + stroke("M186 -120L176 -132", marks, 40) + path("M-126 0C-160 -120 -96 -240 0 -240C96 -240 160 -120 126 0Z", fur) + ellipse(0, -96, 66, 92, light) + stroke("M-118 -92q30 4 40 -10M-124 -56q34 6 46 -8M118 -92q-30 4 -40 -10M124 -56q-34 6 -46 -8", marks, 11) + rect(-62, -110, 48, 112, fur, 24) + rect(14, -110, 48, 112, fur, 24) + ellipse(-40, -8, 36, 18, light) + ellipse(40, -8, 36, 18, light) + face
    + (random.chance(0.6) ? stroke("M-66 -204Q0 -170 66 -204", random.pick(["#e4572e", "#2f8f9d", "#d1495b"]), 14) + circle(0, -180, 13, "#f7c948") : "");
};
const plantPot = (x: number, base: number, size: number, pot: string, leaf: string, kind: number): string => at(x, base,
  part(kind % 3 === 0 ? repeat(7, (i) => at(0, -96, path("M0 0C-26 -50 -22 -130 0 -170C22 -130 26 -50 0 0Z", i % 2 ? leaf : lighter(leaf, 0.15)), 0.75 + (i % 3) * 0.15, -66 + i * 22))
    : kind % 3 === 1 ? stroke("M0 -90L0 -210M0 -140L-44 -190M0 -150L46 -206", darker(leaf, 0.2), 8) + [[0, -236], [-54, -206], [54, -222], [-24, -176], [30, -178]].map(([px, py], i) => circle(px, py, 36, i % 2 ? leaf : lighter(leaf, 0.16))).join("")
    : repeat(5, (i) => stroke(`M0 -90Q${(i - 2) * 30} -${210 - Math.abs(i - 2) * 24} ${(i - 2) * 62} -${150 - Math.abs(i - 2) * 30}`, i % 2 ? leaf : lighter(leaf, 0.18), 17)))
  + path("M-58 -98L58 -98L44 0L-44 0Z", pot) + path("M14 -98L58 -98L44 0L20 0Z", darker(pot, 0.2), 'opacity=".5"') + rect(-66, -112, 132, 24, lighter(pot, 0.12), 6), size);
export { plantPot };

const POTS = ["#c96a45", "#e9a23b", "#2f8f9d", "#f4efe4", "#8d5a97", "#d98f8f"] as const;
const window = (s: Stage, x: number, y: number, width: number, height: number, view: string): string =>
  rect(x - 22, y - 22, width + 44, height + 44, "#fffaf0", 8) + clipped("view", `<rect x="${Math.round(x)}" y="${Math.round(y)}" width="${Math.round(width)}" height="${Math.round(height)}"/>`, view) + rect(x + width / 2 - 8, y, 16, height, "#fffaf0") + rect(x, y + height * 0.42, width, 14, "#fffaf0") + rect(x - 46, y + height + 18, width + 92, 32, darker("#fffaf0", 0.1), 6);
const garden = (s: Stage, x: number, y: number, width: number, height: number): string => vertical("outside", s.mood.sky) + rect(x, y, width, height, "url(#outside)") + circle(x + width * 0.74, y + height * 0.24, 40, s.mood.sun) + repeat(5, (i) => circle(x + (i / 4) * width, y + height * 0.98, width * 0.17, i % 2 ? s.mood.mid : s.mood.near));

export const cat = (s: Stage): string => {
  const { w, h, random, mood } = s;
  const wall = random.pick(["#f3c9a5", "#a9d2c8", "#f2dc9b", "#c9cfe6", "#eab8b0"]);
  const [ww, wh] = [w * 0.34, h * 0.4];
  const [wx, wy] = [w * 0.09, h * 0.12];
  const floor = h * 0.78;
  const rug = random.pick(["#d1495b", "#2f6690", "#3a7d44", "#8d5a97"]);
  return rect(0, 0, w, h, wall) + tile("wall", 90, 90, circle(45, 45, 5, lighter(wall, 0.45))) + rect(0, 0, w, h, "url(#wall)") + window(s, wx, wy, ww, wh, garden(s, wx, wy, ww, wh))
    + rect(0, floor, w, h - floor, "#b97a4b") + rect(0, floor - 16, w, 18, "#fff7ea") + repeat(4, (i) => rect(0, floor + 36 + i * 52, w, 4, "#9c623a")) + ellipse(w * 0.6, h * 0.9, w * 0.36, h * 0.075, rug) + ellipse(w * 0.6, h * 0.9, w * 0.31, h * 0.058, lighter(rug, 0.3)) + ellipse(w * 0.6, h * 0.9, w * 0.26, h * 0.044, rug)
    + plantPot(w * 0.9, h * 0.83, h / 700, random.pick(POTS), mood.near, random.int(0, 2)) + at(w * 0.6, h * 0.91, catFigure(random), 1.12) + at(w * 0.24, h * 0.91, circle(0, -44, 46, "#e4572e") + stroke("M-36 -66Q0 -30 40 -62M-44 -40Q0 -6 44 -34M-12 -88Q-24 -40 8 0M20 -86Q36 -40 24 -4", "#f7a072", 5) + stroke("M34 -14Q90 14 130 -8", "#e4572e", 6));
};

export const rainyWindow = (s: Stage): string => {
  const { w, h, random } = s;
  const pane = { x: w * 0.08, y: h * 0.07, w: w * 0.84, h: h * 0.72 };
  const lamp = random.pick(["#ffd48a", "#ffb48a"]);
  const outside = vertical("outside", ["#4a6278", "#7f97a4", "#a9b6b4"]) + rect(0, 0, w, h, "url(#outside)")
    + repeat(7, (i) => rect(w * (0.05 + i * 0.135), h * random.between(0.3, 0.5), w * 0.13, h, i % 2 ? "#566c7f" : "#62798b")) + repeat(16, () => rect(random.between(0.1, 0.88) * w, h * random.between(0.4, 0.74), 24, 28, lamp, 5, 'opacity=".55"'))
    + repeat(9, () => circle(random.next() * w, h * random.between(0.45, 0.76), random.between(18, 46), random.pick([lamp, "#e87d6a", "#9fd0c9"]), 'opacity=".35"')) + repeat(8, (i) => circle(w * (i / 7), h * 0.8, w * 0.08, "#3f5f58"))
    + repeat(24, () => stroke(`M${random.int(0, w)} ${random.int(0, Math.round(h * 0.7))}l-14 ${random.int(40, 70)}`, "#e4eef0", 3, 'opacity=".45"'))
    + repeat(26, (i) => at(random.between(0.09, 0.9) * w, random.between(0.08, 0.76) * h, path("M0 -14C10 0 11 14 0 16C-11 14 -10 0 0 -14Z", "#eef6f7") + (i % 3 ? "" : stroke("M0 -18L0 -80", "#eef6f7", 4, 'opacity=".5"')), random.between(0.6, 1.3)));
  const cup = random.pick(["#e4572e", "#f2c14e", "#2f8f9d", "#fffaf0"]);
  const sill = h * 0.8;
  return rect(0, 0, w, h, "#c89a75") + clipped("pane", `<rect x="${Math.round(pane.x)}" y="${Math.round(pane.y)}" width="${Math.round(pane.w)}" height="${Math.round(pane.h)}" rx="10"/>`, outside)
    + stroke(`M${pane.x} ${pane.y}h${pane.w}v${pane.h}h-${pane.w}ZM${w / 2} ${pane.y}v${pane.h}`, "#7a4f38", 26) + rect(0, sill, w, h - sill, "#9a6545") + rect(0, sill, w, 20, "#b97f5a")
    + path(`M0 0H${w * 0.17}Q${w * 0.13} ${h * 0.3} ${w * 0.03} ${h * 0.56}L0 ${h * 0.56}Z`, "#e9c9a0") + path(`M${w} 0H${w * 0.83}Q${w * 0.87} ${h * 0.3} ${w * 0.97} ${h * 0.56}L${w} ${h * 0.56}Z`, "#e9c9a0") + stroke(`M${w * 0.05} 0Q${w * 0.06} ${h * 0.3} ${w * 0.01} ${h * 0.5}M${w * 0.95} 0Q${w * 0.94} ${h * 0.3} ${w * 0.99} ${h * 0.5}`, "#d3ab7b", 7)
    + at(w * 0.32, h * 0.92, ellipse(0, 2, 118, 16, "#1d1a2e", 'opacity=".25"') + stroke("M66 -96q62 -6 54 42t-72 30", darker(cup, 0.1), 18) + path("M-78 -128L78 -128L62 -14Q58 0 40 0L-40 0Q-58 0 -62 -14Z", cup) + ellipse(0, -128, 78, 17, darker(cup, 0.25)) + ellipse(0, -126, 66, 12, "#6b3f28") + steam(0, -150)) 
    + at(w * 0.7, h * 0.93, repeat(3, (i) => rect(-130 + i * 10, -34 - i * 34, 260 - i * 24, 32, ["#2f6690", "#f2c14e", "#d1495b"][i], 5) + rect(108 - i * 14, -28 - i * 34, 16, 20, "#fff7e6"))) + plantPot(w * 0.9, h * 0.94, 0.85, "#e9e1d2", "#4f8f62", random.int(0, 2));
};

export const potGarden = (s: Stage): string => {
  const { w, h, random } = s;
  const green = "#3f8d5d";
  const wall = random.pick(["#f7e2bd", "#cfe3da", "#f4cdb8", "#dfe3ef"]);
  const rows = w > h ? [0.5, 0.92] : [0.36, 0.64, 0.93];
  const perRow = w > h ? 6 : 4;
  return rect(0, 0, w, h, wall) + tile("brick", 160, 80, stroke("M0 2H160M0 42H160M40 2V42M120 42V80", darker(wall, 0.1), 3, 'opacity=".5"')) + rect(0, 0, w, h, "url(#brick)") + polygon([[w * 0.2, 0], [w * 0.55, 0], [w * 1.0, h], [w * 0.55, h]], "#ffffff", 'opacity=".22"')
    + repeat(5, (i) => at(w * (0.1 + i * 0.2), 0, stroke(`M0 0L0 ${h * 0.05}`, "#8d6748", 4) + repeat(7, (k) => stroke(`M${(k - 3) * 8} ${h * 0.06}q${(k - 3) * 14} 30 ${(k - 3) * 16} ${50 + (k % 3) * 26}`, k % 2 ? green : lighter(green, 0.2), 9)) + path("M-38 40L38 40L28 84L-28 84Z", POTS[i % 6]), h / 1000))
    + rows.map((y, r) => rect(0, h * y, w, 22, "#a8714a") + rect(0, h * y + 20, w, 8, "#7f5236") + repeat(perRow, (i) => plantPot(w * ((i + 0.5) / perRow), h * y, random.between(0.82, 1.05), random.pick(POTS), [green, "#5a9e4b", "#2f7d5b", "#7dae4c"][(i + r) % 4], i + r * 2 + (i % 2)) + (random.chance(0.35) ? repeat(3, (k) => circle(w * ((i + 0.5) / perRow) + (k - 1) * 40, h * y - 190 - (k % 2) * 30, 15, random.pick(["#e4572e", "#f3b53f", "#ef8fa4"]))) : ""))).join("")
    + at(w * 0.5, h * 0.995, path("M-70 -70L50 -70L40 0L-60 0Z", "#2f8f9d") + stroke("M50 -20L110 -76L128 -70", "#2f8f9d", 14) + stroke("M-66 -60q-52 14 -10 50", "#2f8f9d", 11), 0.9);
};

export const books = (s: Stage): string => {
  const { w, h, random } = s;
  const wall = random.pick(["#2f5d62", "#5b3a4e", "#3d4a6b", "#7a4a35"]);
  const spines = ["#e4572e", "#f2c14e", "#2f8f9d", "#f4efe4", "#d1495b", "#7dae4c", "#8d5a97", "#e8a0a0"];
  const rows = w > h ? 3 : 4;
  const shelfH = h / rows;
  const shelf = (row: number) => {
    const base = (row + 1) * shelfH - 26;
    let x = 30;
    let out = "";
    const gapAt = random.between(0.2, 0.7) * w;
    let gapDone = false;
    while (x < w - 70) {
      if (!gapDone && x > gapAt) {
        gapDone = true;
        out += row % 3 === 0 ? plantPot(x + 80, base, 0.8, "#e9a23b", "#5a9e4b", random.int(0, 2)) : row % 3 === 1 ? at(x + 80, base, rect(-54, -10, 108, 10, "#e9c46a", 4) + stroke("M0 -10L0 -90", "#e9c46a", 9) + path("M-60 -90L-34 -170L34 -170L60 -90Z", "#fff1cf") + circle(0, -110, 130, "#fff1cf", 'opacity=".14"')) : at(x + 80, base, rect(-60, -130, 120, 130, "#fffaf0", 5) + rect(-46, -116, 92, 102, "#9fd0c9") + polygon([[-46, -14], [-6, -84], [18, -44], [30, -62], [46, -14]], "#3f8d5d") + circle(24, -92, 11, "#f2c14e"));
        x += 180;
        continue;
      }
      const bw = random.int(34, 66);
      const bh = shelfH * random.between(0.56, 0.78);
      const color = random.pick(spines);
      out += rect(x, base - bh, bw - 4, bh, color, 4) + rect(x, base - bh * 0.84, bw - 4, 9, darker(color, 0.3)) + (bw > 46 ? rect(x + bw / 2 - 7, base - bh * 0.66, 10, bh * 0.34, lighter(color, 0.5), 4) : "");
      x += bw;
    }
    return rect(0, row * shelfH, w, 20, "#1d1a2e", 0, 'opacity=".18"') + out + rect(0, base, w, 26, "#c98d5a") + rect(0, base + 20, w, 7, "#94623c");
  };
  return rect(0, 0, w, h, wall) + repeat(rows, shelf) + rect(0, 0, 24, h, "#b97a4b") + rect(w - 24, 0, 24, h, "#a86c40");
};

export const marketStall = (s: Stage): string => {
  const { w, h, random, mood } = s;
  const [main, light] = random.pick([["#e4572e", "#fff3dc"], ["#2f8f9d", "#fff3dc"], ["#e9a23b", "#fff7e6"], ["#3a7d44", "#f7f3dc"]]);
  const seller = { skin: random.pick(SKIN), hair: random.pick(HAIR) };
  const goods = random.shuffle([
    ["#e4572e", "#f08a5b"], ["#7dae4c", "#a4cc6b"], ["#f2c14e", "#f9dc87"], ["#8d5a97", "#b78bc0"], ["#e98a2e", "#f6b36a"], ["#3f8d5d", "#6fb06c"],
  ]);
  const stripes = 10;
  const awning = h * (w > h ? 0.2 : 0.24);
  const counter = h * 0.6;
  const cols = w > h ? 4 : 3;
  const fruit = (cw: number, [dark, bright]: string[]) => repeat(3, (r) => repeat(6 - (r % 2), (i) => circle(cw * 0.13 + (r % 2) * cw * 0.07 + i * cw * 0.146, -r * cw * 0.09, cw * 0.082, (i + r) % 3 ? dark : bright)));
  const crate = (x: number, y: number, cw: number, colors: string[]) => at(x, y, part(fruit(w / cols - 34, colors)), cw / (w / cols - 34)) + at(x, y, part(rect(0, 0, w / cols - 34, h * 0.12, "#c98d5a", 5) + rect(0, h * 0.036, w / cols - 34, 7, "#94623c") + rect(0, h * 0.08, w / cols - 34, 7, "#94623c")), cw / (w / cols - 34)) + at(x + cw * 0.5, y + h * 0.055, part(rect(-44, -22, 88, 46, "#fffaf0", 5) + rect(-28, -6, 56, 9, "#5b5566", 4)));
  return vertical("back", [mix(mood.near, "#f7e2bd", 0.6), "#f7e2bd"]) + rect(0, 0, w, h, "url(#back)") + repeat(6, (i) => rect(w * (i / 6) + 20, h * 0.28, w / 6 - 40, h * 0.3, i % 2 ? "#d9b98c" : "#cda878", 8))
    + at(w * 0.5, counter + 40, path("M-120 0L-116 -150Q-110 -196 -50 -198L50 -198Q110 -196 116 -150L120 0Z", "#fff7e6") + path("M-64 0L-60 -170L60 -170L64 0Z", main) + rect(-24, -230, 48, 44, darker(seller.skin, 0.12)) + circle(0, -276, 66, seller.skin) + path("M-68 -276C-76 -360 76 -360 68 -276C40 -310 -30 -318 -68 -276Z", seller.hair) + path("M-96 -302Q0 -330 96 -302Q70 -318 58 -346Q0 -388 -58 -346Q-70 -318 -96 -302Z", "#e2b870") + circle(-22, -274, 6, "#231f28") + circle(22, -274, 6, "#231f28") + stroke("M-20 -250Q0 -230 20 -250", "#7a3b36", 6) + circle(-40, -256, 11, "#e4806a", 'opacity=".4"') + circle(40, -256, 11, "#e4806a", 'opacity=".4"'), w > h ? 0.72 : h / 960)
    + repeat(3, (i) => at(w * (0.13 + i * 0.045), awning + 40, stroke("M0 0L0 40", "#8d6748", 5) + repeat(4, (k) => stroke(`M0 36q${(k - 1.5) * 26} 24 ${(k - 1.5) * 28} 84`, k % 2 ? "#f2c14e" : "#e9ae2f", 17)), 1)) + [0.8, 0.88].map((x) => at(w * x, awning + 30, stroke("M0 0L0 50", "#8d6748", 4) + part(repeat(4, (k) => circle(k % 2 ? 13 : -13, 60 + k * 26, 22, "#f3e3cf") + circle(k % 2 ? 9 : -17, 54 + k * 26, 8, "#ffffff"))))).join("")
    + repeat(cols, (i) => crate(w * (i / cols) + 10, counter, w / cols - 20, goods[i])) + rect(0, counter + h * 0.12, w, h * 0.3, "#8f5f41") + repeat(cols, (i) => crate(w * (i / cols) + 24, h * 0.86, w / cols - 48, goods[(i + 3) % 6]))
    + rect(18, awning, 20, h, "#7f5236") + rect(w - 38, awning, 20, h, "#7f5236")
    + repeat(stripes, (i) => path(`M${(w / stripes) * i} 0H${(w / stripes) * (i + 1)}V${awning}a${w / stripes / 2} ${w / stripes / 2.4} 0 0 1 -${w / stripes} 0Z`, i % 2 ? light : main)) + rect(0, awning - 12, w, 12, "#1d1a2e", 0, 'opacity=".12"');
};

export const cake = (s: Stage): string => {
  const { w, h, random } = s;
  const back = random.pick(["#f7c8bd", "#bfe0d8", "#f9dfa6", "#d3cdeb"]);
  const icing = random.pick(["#fff7ec", "#f08aa8", "#8fd0c4", "#fbd38a"]);
  const sponge = random.pick(["#8b5a3c", "#e3b56b", "#c4574f"]);
  const drip = "M-190 0L-190 30Q-170 62 -150 34Q-130 10 -108 42Q-90 78 -66 38Q-46 8 -20 44Q0 74 22 40Q46 6 68 42Q92 76 112 36Q130 10 150 40Q172 66 190 30L190 0Z";
  const flags = ["#e4572e", "#f2a541", "#2f8f9d", "#d1495b", "#7dae4c"];
  const string = (y: number, dip: number) => stroke(`M0 ${y}Q${w / 2} ${y + dip * 2} ${w} ${y}`, "#ffffff", 5) + repeat(12, (i) => {
    const t = (i + 0.5) / 12;
    return at(w * t, y + dip * 4 * t * (1 - t), polygon([[-30, 0], [30, 0], [0, 58]], flags[i % 5]));
  });
  return rect(0, 0, w, h, back) + repeat(26, () => circle(random.next() * w, random.next() * h * 0.7, random.between(5, 14), random.pick(["#ffffff", ...flags]), 'opacity=".45"')) + string(h * 0.05, 70) + string(h * 0.13, 40)
    + [[0.13, 0.42, "#e4572e"], [0.24, 0.32, "#f2a541"], [0.87, 0.38, "#2f8f9d"]].map(([x, y, c]) => stroke(`M${w * (x as number)} ${h * (y as number)}q20 160 -10 ${Math.round(h * 0.4)}`, "#ffffff", 3) + ellipse(w * (x as number), h * (y as number), 58, 72, c as string) + ellipse(w * (x as number) - 18, h * (y as number) - 26, 12, 18, "#ffffff", 'opacity=".5"')).join("")
    + rect(0, h * 0.8, w, h * 0.2, lighter(back, 0.55)) + rect(0, h * 0.8, w, 10, darker(back, 0.12))
    + at(w * 0.5, h * 0.86, ellipse(0, 6, 290, 24, "#1d1a2e", 'opacity=".16"') + path("M-60 0L-30 -70L30 -70L60 0Z", "#fffaf0") + ellipse(0, -76, 270, 26, "#fffaf0") + ellipse(0, -82, 250, 20, "#e9e1d2")
      + rect(-190, -230, 380, 148, sponge, 14) + rect(-190, -166, 380, 18, icing) + at(0, -232, path(drip, icing)) + ellipse(0, -232, 190, 26, lighter(icing, 0.3))
      + rect(-124, -352, 248, 122, sponge, 12) + at(0, -354, path(drip, icing), 0.653) + ellipse(0, -354, 124, 18, lighter(icing, 0.3)) + repeat(5, (i) => rect(-72 + i * 34, -420, 11, 62, flags[i], 4) + path(`M${-66 + i * 34} -454C${-52 + i * 34} -438 ${-56 + i * 34} -424 ${-66 + i * 34} -424C${-76 + i * 34} -424 ${-80 + i * 34} -438 ${-66 + i * 34} -454Z`, "#f7b32b")) + repeat(7, (i) => circle(-162 + i * 54, -246, 17, "#d1303c") + circle(-167 + i * 54, -252, 5, "#ffffff", 'opacity=".7"')), h / 900);
};

export const desk = (s: Stage): string => {
  const { w, h, random, mood } = s;
  const wall = random.pick(["#dfe7ea", "#f4d9c2", "#cfe0d2", "#e6dcef"]);
  const top = h * 0.7;
  const accent = random.pick(["#e4572e", "#2f8f9d", "#8d5a97", "#e9a23b"]);
  const [wx, wy, ww, wh] = [w * 0.08, h * 0.1, w * 0.3, h * 0.36];
  return rect(0, 0, w, h, wall) + window(s, wx, wy, ww, wh, garden(s, wx, wy, ww, wh)) + [[0.56, 0.14, "#f2c14e"], [0.72, 0.1, "#9fd0c9"], [0.72, 0.28, "#eda79c"], [0.56, 0.31, "#b9d28b"]].map(([x, y, c]) => at(w * (x as number), h * (y as number), rect(0, 0, 118, 118, c as string, 4) + rect(18, 34, 80, 8, "#1d1a2e", 4, 'opacity=".35"') + rect(18, 56, 58, 8, "#1d1a2e", 4, 'opacity=".35"') + circle(59, 10, 7, accent), h / 1000)).join("")
    + rect(0, top, w, h - top, "#c98d5a") + rect(0, top, w, 16, "#dfa977") + rect(0, h * 0.94, w, h * 0.06, "#94623c")
    + at(w * 0.52, h * 0.84, ellipse(0, 8, 300, 18, "#1d1a2e", 'opacity=".2"') + rect(-200, -270, 400, 256, "#3b3a48", 16) + rect(-184, -254, 368, 218, "#fdf8ec", 5) + rect(-184, -254, 80, 218, accent) + repeat(4, (i) => rect(-170, -232 + i * 34, 50, 12, "#ffffff", 6, 'opacity=".7"')) + repeat(4, (i) => rect(-80, -226 + i * 30, 240 - (i % 3) * 50, 12, "#cfc8bb", 6)) + repeat(5, (i) => rect(-74 + i * 44, -62 - [30, 54, 40, 70, 48][i], 28, [30, 54, 40, 70, 48][i], i % 2 ? accent : "#7ea6b8", 3)) + path("M-250 -14L250 -14L276 8L-276 8Z", "#c4c6d0") + rect(-60, -14, 120, 8, "#a5a8b6", 4), h / 900)
    + at(w * 0.86, top + 24, rect(-60, -12, 120, 14, "#3b3a48", 6) + stroke("M0 -10L-30 -170L-110 -250", "#3b3a48", 11) + at(-120, -256, path("M-70 50L-26 -30L36 -14L40 68Z", accent) + ellipse(-14, 62, 58, 14, "#ffe9b0"), 1, 22) + polygon([[-190, -190], [-80, -174], [-60, 30], [-330, 30]], "#ffe9b0", 'opacity=".22"'), h / 900)
    + at(w * 0.17, h * 0.87, rect(-46, -92, 92, 92, accent, 10) + stroke("M46 -72q46 4 0 50", accent, 13) + steam(0, -104)) + plantPot(w * 0.05 + 40, top + 14, 0.75, "#fffaf0", mood.near, random.int(0, 2)) + at(w * 0.76, h * 0.93, rect(-90, -28, 190, 28, "#f2c14e", 4) + rect(-80, -54, 170, 26, "#2f6690", 4) + stroke("M-60 -64L70 -72", "#e4572e", 9));
};

export const classroom = (s: Stage): string => {
  const { w, h, random } = s;
  const wall = random.pick(["#f6e3b8", "#cde4dd", "#f3d2c1"]);
  const board = { x: w * 0.16, y: h * 0.12, w: w * 0.68, h: h * 0.38 };
  const rows = [[0.78, 0.8, 3], [1.0, 1.05, 2]];
  const pupil = (x: number, base: number, size: number, i: number) => {
    const skin = random.pick(SKIN);
    const veiled = i % 3 === 1;
    return at(x, base, path("M-86 0L-80 -96Q-72 -132 -28 -134L28 -134Q72 -132 80 -96L86 0Z", "#fffdf6") + (veiled ? path("M-66 -110C-86 -262 86 -262 66 -110Q0 -70 -66 -110Z", "#fbf6ea") + path("M-66 -110Q0 -70 66 -110L60 -92Q0 -54 -60 -92Z", "#e7ddca") : rect(-20, -160, 40, 34, darker(skin, 0.1)) + circle(-54, -196, 12, skin) + circle(54, -196, 12, skin) + path("M-56 -190C-68 -268 68 -268 56 -190C54 -150 30 -142 0 -142C-30 -142 -54 -150 -56 -190Z", random.pick(HAIR))) + polygon([[-20, -130], [20, -130], [0, -112]], "#d1303c"), size);
  };
  return rect(0, 0, w, h, wall) + rect(0, h * 0.62, w, h * 0.38, "#c9a27c") + rect(0, h * 0.6, w, 20, "#fffaf0") + rect(board.x - 20, board.y - 20, board.w + 40, board.h + 40, "#a8714a", 8) + rect(board.x, board.y, board.w, board.h, "#2f5d50")
    + at(board.x + board.w / 2, board.y + board.h / 2, stroke("M-230 -76L-110 -76M-230 -40L-150 -40M-60 60L0 -70L60 60ZM-60 60L60 60", "#f4efe0", 6) + circle(170, -20, 62, "none", 'stroke="#f2c14e" stroke-width="6"') + stroke("M170 -20L214 -64M-230 30q30 -36 60 0t60 0", "#f7a072", 6), Math.min(board.w / 620, board.h / 220))
    + rect(board.x + board.w * 0.7, board.y + board.h, 90, 10, "#fffaf0", 4) + [0.07, 0.93].map((x, i) => at(w * x, h * 0.26, rect(-44, -60, 88, 120, "#fffaf0", 4) + rect(-34, -50, 68, 70, i ? "#9fd0c9" : "#eda79c") + rect(-30, 32, 60, 8, "#bdb3a3", 4), h / 1000)).join("")
    + rows.map(([y, size, count], r) => repeat(count, (i) => {
      const x = w * ((i + 0.5) / count);
      const scale = (size * Math.min(w, h * 1.1)) / 1100;
      return pupil(x - 66 * scale * (count === 2 ? 1.2 : 1), h * y - 40, scale, i + r) + (w > h || count === 2 ? pupil(x + 90 * scale * 1.1, h * y - 40, scale, i + r + 1) : "") + rect(x - (w / count) * 0.44, h * y - 62, (w / count) * 0.88, 30, "#dfa977", 6) + rect(x - (w / count) * 0.42, h * y - 34, (w / count) * 0.84, 90, "#b97a4b");
    })).join("");
};
