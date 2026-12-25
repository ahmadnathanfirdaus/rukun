import { createRandom, type Random } from "./random.ts";
import { at, circle, clipped, darker, ellipse, lighter, mix, path, rect, repeat, stroke, svg, tile } from "./drawing/svg.ts";

/** How the drawn person looks. The seed keeps it in its remainder, so a seeder can match pictures and names. */
export const LOOKS = ["man", "woman", "veiled"] as const;
export type Look = (typeof LOOKS)[number];
export const avatarSeed = (look: Look, variant: number): number => variant * LOOKS.length + LOOKS.indexOf(look);

const SKINS = ["#f6d3b3", "#edbe97", "#dda679", "#c98d60", "#b0754b", "#8f5a3a"] as const;
const HAIRS = ["#1f1c26", "#2a2129", "#3b2a27", "#50362a"] as const;
const BACKDROPS = ["#f6b26b", "#8fc7c1", "#f29a8e", "#a8b8e6", "#f3cf6d", "#a9cf9b", "#d9a7cf", "#7fb3d5", "#efc3a4", "#c4b4e3"] as const;
const FABRICS = ["#e4572e", "#2f6690", "#1f7a8c", "#3a7d44", "#8d5a97", "#d1495b", "#4a4e69", "#e9a23b", "#f4efe4", "#33415c", "#7a4a35"] as const;
const VEILS = ["#d98f8f", "#2f5d62", "#f0dcc3", "#6b5b95", "#33415c", "#c96a45", "#8fb8a8", "#e7a9b5", "#5b3a4e", "#fbf6ea", "#a9834f"] as const;

const HEAD = "M136 168C136 98 166 82 200 82S264 98 264 168C264 222 236 254 200 254S136 222 136 168Z";

const MEN_HAIR: ((color: string) => string)[] = [
  // Side part
  (c) => path("M130 172C118 96 160 58 210 62C262 64 284 108 270 172C266 150 258 136 246 126C214 132 178 124 162 108C156 126 138 142 130 172Z", c),
  // Short crop
  (c) => path("M132 160C124 96 158 66 200 66S276 96 268 160C262 132 250 114 240 110Q200 98 160 110C150 114 138 132 132 160Z", c),
  // Quiff
  (c) => path("M132 164C120 110 140 84 156 82C166 48 238 40 262 74C282 98 276 134 268 164C264 140 256 126 246 118C222 126 180 124 158 116C146 124 136 140 132 164Z", c),
  // Curls
  (c) => [[142, 130, 25], [152, 98, 27], [184, 78, 28], [220, 78, 28], [250, 98, 27], [260, 130, 25]].map(([x, y, r]) => circle(x, y, r, c)).join("") + path("M140 126Q200 88 262 126L258 104Q200 66 146 104Z", c),
  // Fringe
  (c) => path("M130 178C114 94 160 60 204 62C256 62 288 100 270 178C268 158 264 148 258 140L240 144L228 128L208 146L190 128L174 146L158 134C144 146 134 156 130 178Z", c),
];
/** Back hair and front hair. */
const WOMEN_HAIR: ((color: string) => [string, string])[] = [
  // Long, parted in the middle
  (c) => [path("M116 190C100 90 152 52 200 52S300 90 284 190C282 250 300 290 304 322C262 344 138 344 96 322C100 290 118 250 116 190Z", c), path("M128 196C120 108 158 66 200 64C242 66 280 108 272 196C264 150 240 116 200 92C160 116 136 150 128 196Z", c)],
  // Bob with a fringe
  (c) => [path("M112 230C94 100 146 54 200 54S306 100 288 230Q286 256 262 258L138 258Q114 256 112 230Z", c), path("M128 180C116 96 156 60 200 60S284 96 272 180C268 160 262 148 256 140Q200 154 144 140C138 148 132 160 128 180Z", c)],
  // Bun
  (c) => [circle(200, 48, 36, c), path("M130 172C112 92 160 58 200 58S288 92 270 172C262 134 246 116 226 106Q176 108 150 134C140 146 134 156 130 172Z", c) + stroke("M172 66Q200 76 228 66", lighter(c, 0.35), 6)],
  // Side ponytail
  (c) => [path("M258 100C320 110 322 210 300 300C292 330 262 320 262 296C274 240 270 180 250 150Z", c), path("M130 174C114 92 158 58 204 60C258 62 288 98 270 174C262 140 250 122 236 112C204 134 158 130 130 174Z", c) + circle(268, 122, 12, "#e4572e")],
  // Loose waves
  (c) => [[[112, 170, 34], [104, 216, 36], [112, 264, 38], [132, 304, 34], [288, 170, 34], [296, 216, 36], [288, 264, 38], [268, 304, 34], [150, 100, 44], [200, 82, 46], [250, 100, 44]].map(([x, y, r]) => circle(x, y, r, c)).join(""), path("M126 190C116 100 164 60 214 64C262 68 284 110 274 190C268 150 252 122 228 104C202 134 148 134 126 190Z", c)],
];

const clothes = (random: Random, look: Look, skin: string): string => {
  const color = random.pick(FABRICS);
  const body = "M40 400C42 330 92 304 150 292Q200 316 250 292C308 304 358 330 360 400Z";
  const base = path(body, color);
  const shade = darker(color, 0.22);
  const collar = path("M150 292L200 350L250 292L268 304L226 362L200 336L174 362L132 304Z", lighter(color, 0.3));
  const kind = random.int(0, look === "man" ? 5 : 4);
  if (kind === 0) {
    // Batik
    const gold = mix(color, "#f7d794", 0.65);
    return tile("batik", 44, 44, rect(0, 0, 44, 44, color) + [0, 90].map((a) => at(22, 22, ellipse(0, -10, 5, 10, gold) + ellipse(0, 10, 5, 10, gold), 1, a)).join("") + circle(0, 0, 4, gold) + circle(44, 0, 4, gold) + circle(0, 44, 4, gold) + circle(44, 44, 4, gold), "rotate(45)") + path(body, "url(#batik)") + (look === "man" ? collar + stroke("M200 344L200 400", shade, 4) + circle(210, 372, 4, "#fff7e6") : path("M150 292Q200 366 250 292L262 298Q200 386 138 298Z", gold));
  }
  if (kind === 1) return base + path("M150 292Q200 342 250 292L260 297Q200 360 140 297Z", shade);
  if (kind === 2) return base + path("M156 290Q200 340 244 290L244 306L212 400L188 400L156 306Z", lighter(skin, 0) === color ? "#ffffff" : "#fffaf0") + path("M148 290L186 400L120 400Q112 330 148 290ZM252 290L214 400L280 400Q288 330 252 290Z", shade);
  if (kind === 3) return base + clipped("body", `<path d="${body}"/>`, repeat(5, (i) => rect(0, 318 + i * 30, 400, 13, lighter(color, 0.55)))) + path("M150 292Q200 342 250 292L260 297Q200 360 140 297Z", shade);
  if (kind === 4) return base + path("M126 296C130 348 270 348 274 296L254 290Q200 330 146 290Z", shade) + stroke("M182 336L178 376M218 336L222 376", lighter(color, 0.5), 5);
  return base + collar + stroke("M200 344L200 400", shade, 4) + circle(200, 376, 4, "#fff7e6");
};

const face = (random: Random, skin: string, look: Look, hair: string): string => {
  const line = darker(skin, 0.62);
  const lift = random.between(-3, 3);
  const brow = look === "man" ? 7 : 4.5;
  const happyEyes = random.chance(0.22);
  const eye = (x: number) => (happyEyes ? stroke(`M${x - 12} 176Q${x} 162 ${x + 12} 176`, "#2a2129", 5.5) : ellipse(x, 173, 7.5, 9, "#2a2129") + circle(x + 2.5, 169.5, 2.6, "#ffffff") + (look === "man" ? "" : stroke(`M${x - 10} 167Q${x} 158 ${x + 11} 166`, "#2a2129", 3.5)));
  const lips = look === "man" ? darker(skin, 0.45) : random.pick(["#c94f5d", "#b8525a", "#d1605e"]);
  const mouth = random.pick([
    stroke("M178 217Q200 236 222 217", lips, 5.5),
    path("M174 213Q200 220 226 213Q222 242 200 242T174 213Z", "#7d2a33") + path("M179 215Q200 221 221 215L219 223Q200 228 181 223Z", "#ffffff") + path("M188 237Q200 228 212 237Q200 245 188 237Z", "#e07a7a"),
    stroke("M182 220Q202 232 220 214", lips, 5.5),
    path("M178 215Q200 222 222 215Q218 234 200 234T178 215Z", "#ffffff") + stroke("M178 215Q200 222 222 215Q218 234 200 234T178 215Z", lips, 4),
  ]);
  return stroke(`M160 ${151 + lift}Q172 ${143 + lift} 186 ${149 + lift}M214 ${149 + lift}Q228 ${143 + lift} 240 ${151 + lift}`, look === "veiled" ? "#33262a" : darker(hair, 0.1), brow)
    + eye(173) + eye(227) + ellipse(156, 200, 14, 9, "#e8685a", 'opacity=".28"') + ellipse(244, 200, 14, 9, "#e8685a", 'opacity=".28"') + stroke("M200 178Q206 194 198 198", line, 4, 'opacity=".55"') + mouth;
};
const GLASSES = [
  (c: string) => circle(172, 174, 25, "#ffffff", `fill-opacity=".18" stroke="${c}" stroke-width="5"`) + circle(228, 174, 25, "#ffffff", `fill-opacity=".18" stroke="${c}" stroke-width="5"`) + stroke("M197 172Q200 168 203 172M147 170L136 166M253 170L264 166", c, 5),
  (c: string) => rect(145, 154, 50, 38, "#ffffff", 10, `fill-opacity=".18" stroke="${c}" stroke-width="6"`) + rect(205, 154, 50, 38, "#ffffff", 10, `fill-opacity=".18" stroke="${c}" stroke-width="6"`) + stroke("M195 168L205 168M145 166L136 163M255 166L264 163", c, 6),
];
const beard = (random: Random, color: string): string => random.pick([
  () => path("M136 176C138 230 160 262 200 262S262 230 264 176C258 206 244 204 226 204Q200 196 174 204C156 204 142 206 136 176ZM180 214Q200 208 220 214Q220 238 200 238T180 214Z", color, 'fill-rule="evenodd"'),
  () => path("M172 212Q180 198 200 204Q220 198 228 212Q214 206 200 209Q186 206 172 212Z", color),
  () => path("M184 244Q200 236 216 244Q212 264 200 264T184 244Z", color) + path("M172 212Q180 199 200 204Q220 199 228 212Q214 206 200 209Q186 206 172 212Z", color),
])();

const backdrop = (random: Random): string => {
  const color = random.pick(BACKDROPS);
  const soft = lighter(color, 0.28);
  return rect(0, 0, 400, 400, color) + random.pick([
    () => circle(200, 190, 158, soft),
    () => circle(330, 70, 110, soft) + circle(50, 330, 90, soft),
    () => path("M0 250Q100 170 200 240T400 200V400H0Z", soft),
    () => repeat(5, (i) => at(200, 200, rect(-300, -270 + i * 120, 600, 52, soft), 1, -32)),
    () => tile("dots", 50, 50, circle(25, 25, 6, soft)) + rect(0, 0, 400, 400, "url(#dots)"),
  ])();
};

/** A friendly portrait that also reads well when cropped to a circle. */
export const drawAvatar = (seed: number): string => {
  const random = createRandom(`avatar:${seed}`);
  const look = LOOKS[seed % LOOKS.length];
  const skin = random.pick(SKINS);
  const elder = random.chance(0.12);
  const hair = elder ? random.pick(["#c9c6c4", "#a5a1a3", "#e6e2dc"]) : random.pick(HAIRS);
  const wearsGlasses = random.chance(elder ? 0.6 : 0.26);
  const frame = random.pick(["#2a2129", "#7a4a35", "#2f5d62", "#8a2f3b"]);
  const [back, front] = look === "woman" ? random.pick(WOMEN_HAIR)(hair) : ["", look === "man" ? random.pick(MEN_HAIR)(hair) : ""];
  const veil = random.pick(VEILS);

  const neck = path("M170 226L170 292Q200 334 230 292L230 226Z", darker(skin, 0.13));
  const ears = circle(136, 180, 14, darker(skin, 0.06)) + circle(264, 180, 14, darker(skin, 0.06));
  const wrinkles = elder ? stroke("M150 190L142 196M250 190L258 196M176 126Q200 120 224 126", darker(skin, 0.35), 3, 'opacity=".5"') : "";
  const cap = look === "man" && random.chance(0.2)
    ? path("M136 126Q130 72 142 62Q200 40 258 62Q270 72 264 126Q200 104 136 126Z", random.pick(["#22202b", "#22202b", "#33262a", "#2f3e5c"])) + path("M142 62Q200 40 258 62Q200 74 142 62Z", "#ffffff", 'opacity=".12"') : "";
  const veilBack = path("M106 200C92 84 150 40 200 40S308 84 294 200C292 262 316 300 326 336C280 372 120 372 74 336C84 300 108 262 106 200Z", darker(veil, 0.16));
  const veilFront = path("M112 190C104 88 152 48 200 48S296 88 288 190C284 236 262 274 240 292C286 304 318 322 334 352C300 396 100 396 66 352C82 322 114 304 160 292C138 274 116 236 112 190ZM200 90C158 90 142 126 142 172C142 222 170 254 200 254S258 222 258 172C258 126 242 90 200 90Z", veil, 'fill-rule="evenodd"')
    + stroke("M150 296Q206 330 262 300M108 340Q200 380 300 334M230 296Q214 330 170 352", darker(veil, 0.22), 5, 'opacity=".55"') + stroke("M142 172C142 126 158 90 200 90S258 126 258 172", lighter(veil, 0.3), 5) + (random.chance(0.4) ? circle(244, 300, 6, "#f7d794") : "");

  const person = back + (look === "veiled" ? veilBack : "") + neck + clothes(random, look, skin) + (look === "veiled" ? "" : ears) + path(HEAD, skin) + wrinkles
    + face(random, skin, look, hair) + (look === "man" && random.chance(elder ? 0.6 : 0.34) ? beard(random, hair) : "") + front + cap + (look === "veiled" ? veilFront : "")
    + (look === "woman" && random.chance(0.6) ? circle(134, 200, 6, "#f7d060") + circle(266, 200, 6, "#f7d060") : "") + (wearsGlasses ? random.pick(GLASSES)(frame) : "");
  return svg(400, 400, backdrop(random) + at(0, 14, person));
};
