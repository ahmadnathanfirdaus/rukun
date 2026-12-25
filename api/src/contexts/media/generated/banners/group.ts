import altTexts from "../alt-texts.json";
import { MOODS, type Mood, type Stage } from "../drawing/landscape.ts";
import { at, circle, darker, ellipse, lighter, path, rect, repeat, svg, tile } from "../drawing/svg.ts";
import { beach, cityNight, footballField, lake, mountainCamp, riceTerraces, train, village, windingRoad } from "../photos/nature.ts";
import { catFigure, plantPot } from "../photos/things.ts";
import type { Draw } from "../props/draw.ts";
import { camera, headphones, laptop, phone, speaker } from "../props/gadgets.ts";
import { armchair, bookshelf, box, cookieJar, cookware, floorLamp, potted, riceCooker, toolbox, woodTable } from "../props/household.ts";
import { aquarium, blocks, bookStack, chess, footballKit, guitar, stroller, teddy } from "../props/leisure.ts";
import { bicycle, car, scooter } from "../props/transport.ts";
import { backpack, batikShirt, dress, handbag, sneakers } from "../props/wear.ts";
import { createRandom } from "../random.ts";

const cat: Draw = (_, random) => catFigure(random);
const plant: Draw = (color, random) => plantPot(0, 0, 1.9, color, random.pick(["#3f8d5d", "#5a9e4b", "#2f7d5b"]), random.int(0, 2));

type Theme = { props: Draw[] } | { scene: (stage: Stage) => string };
/** Order matters: it is part of every seed. Add new themes at the end. */
const THEMES = {
  cooking: { props: [cookware, riceCooker, cookieJar, plant] },
  garden: { props: [potted, plant, potted, plant, potted] },
  football: { scene: footballField },
  cats: { props: [cat, cat, cat, cat] },
  books: { props: [bookStack, floorLamp, bookshelf, armchair] },
  cycling: { props: [bicycle, backpack, bicycle] },
  hiking: { scene: mountainCamp },
  city: { scene: cityNight },
  village: { scene: village },
  photography: { props: [camera, backpack, phone, camera] },
  music: { props: [guitar, speaker, headphones, guitar] },
  parenting: { props: [teddy, blocks, stroller] },
  fashion: { props: [batikShirt, handbag, dress, sneakers] },
  business: { props: [box, laptop, cookieJar, box] },
  farming: { scene: riceTerraces },
  fishing: { scene: lake },
  train: { scene: train },
  motoring: { props: [scooter, car, scooter] },
  chess: { props: [armchair, chess, bookStack] },
  aquarium: { props: [aquarium, plant, aquarium] },
  beach: { scene: beach },
  technology: { props: [laptop, phone, headphones, speaker] },
  running: { props: [sneakers, backpack, footballKit] },
  crafts: { props: [toolbox, woodTable, floorLamp, toolbox] },
  touring: { scene: windingRoad },
} satisfies Record<string, Theme>;
export type GroupTheme = keyof typeof THEMES;
export const GROUP_THEMES = Object.keys(THEMES) as GroupTheme[];
export const groupSeed = (theme: GroupTheme, variant: number): number => variant * GROUP_THEMES.length + GROUP_THEMES.indexOf(theme);
export const describeGroup = (seed: number): { theme: GroupTheme; alt: string } => {
  const theme = GROUP_THEMES[seed % GROUP_THEMES.length];
  return { theme, alt: altTexts.groups[theme] };
};

const BACKDROPS = ["#2f8f9d", "#e9a23b", "#d8695a", "#5b7fb0", "#4f9a72", "#8d6aa8", "#e08b72"] as const;
/** In the same order as the backdrops, so an object never disappears into the color behind it. */
const COLORS = ["#2a8f98", "#e8ab35", "#d9483b", "#2f6fa3", "#3d8b5c", "#84609c", "#e08b9b"] as const;
const [W, H] = [1200, 450];

const showcase = (props: Draw[], seed: number): string => {
  const random = createRandom(`group:${seed}`);
  const back = random.pick(BACKDROPS);
  const soft = lighter(back, 0.16);
  const colors = random.shuffle(COLORS.filter((_, i) => BACKDROPS[i] !== back));
  const pattern = random.pick([
    () => tile("deco", 60, 60, circle(30, 30, 6, soft)) + rect(0, 0, W, H, "url(#deco)"),
    () => circle(180, 120, 210, soft) + circle(980, 90, 260, soft) + circle(600, 420, 240, soft),
    () => repeat(9, (i) => at(i * 160 - 60, 225, rect(-34, -420, 68, 840, soft), 1, 28)),
    () => path("M0 210Q150 90 300 200T600 190T900 210T1200 170V450H0Z", soft) + path("M0 290Q200 190 400 290T800 280T1200 270V450H0Z", lighter(back, 0.26)),
  ])();
  const gap = W / props.length;
  return rect(0, 0, W, H, back) + pattern + rect(0, 392, W, 58, "#f6e3c5") + rect(0, 392, W, 10, "#ffffff", 0, 'opacity=".6"')
    + props.map((draw, i) => {
      const x = gap * (i + 0.5);
      return ellipse(x + 8, 414, props.length > 3 ? 126 : 150, 11, darker("#f6e3c5", 0.5), 'opacity=".3"') + at(x, 414, draw(colors[i % colors.length], random), props.length > 3 ? 0.5 : 0.6);
    }).join("");
};
export const drawGroup = (seed: number): string => {
  const theme: Theme = THEMES[GROUP_THEMES[seed % GROUP_THEMES.length]];
  if ("props" in theme) return svg(W, H, showcase(theme.props, seed));
  const random = createRandom(`group:${seed}`);
  const mood: Mood = random.pick([MOODS.day, MOODS.dawn, MOODS.golden]);
  return svg(W, H, theme.scene({ w: W, h: H, random, mood }));
};
