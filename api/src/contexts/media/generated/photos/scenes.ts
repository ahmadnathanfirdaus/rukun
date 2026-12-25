import type { Mood, Stage } from "../drawing/landscape.ts";
import { MOODS } from "../drawing/landscape.ts";
import { svg } from "../drawing/svg.ts";
import altTexts from "../alt-texts.json";
import { createRandom } from "../random.ts";
import { beach, cityNight, floodedVillage, flowers, footballField, kites, lake, mountainCamp, riceTerraces, train, village, waterfall, windingRoad } from "./nature.ts";
import { books, cake, cat, classroom, coffee, desk, marketStall, meal, noodleBowl, potGarden, rainyWindow } from "./things.ts";

interface Scene {
  draw: (stage: Stage) => string;
  moods: (keyof typeof MOODS)[];
}
const ANY_LIGHT: (keyof typeof MOODS)[] = ["day", "dawn", "golden", "misty", "dusk"];
/** Order matters: it is part of every seed. Add new scenes at the end. */
const SCENES = {
  riceTerraces: { draw: riceTerraces, moods: ["day", "dawn", "golden", "misty"] },
  beach: { draw: beach, moods: ANY_LIGHT },
  city: { draw: cityNight, moods: ["dusk"] },
  mountain: { draw: mountainCamp, moods: ANY_LIGHT },
  meal: { draw: meal, moods: ["day"] },
  cat: { draw: cat, moods: ["day", "dawn", "golden"] },
  coffee: { draw: coffee, moods: ["day"] },
  football: { draw: footballField, moods: ["day", "golden", "misty"] },
  train: { draw: train, moods: ANY_LIGHT },
  market: { draw: marketStall, moods: ["day", "golden"] },
  rain: { draw: rainyWindow, moods: ["misty"] },
  garden: { draw: potGarden, moods: ["day"] },
  books: { draw: books, moods: ["day"] },
  lake: { draw: lake, moods: ANY_LIGHT },
  waterfall: { draw: waterfall, moods: ["day", "misty"] },
  road: { draw: windingRoad, moods: ["day", "dawn", "golden", "misty"] },
  kites: { draw: kites, moods: ["day", "dawn", "golden"] },
  village: { draw: village, moods: ["day", "dawn", "golden"] },
  flood: { draw: floodedVillage, moods: ["misty"] },
  flowers: { draw: flowers, moods: ["day", "misty"] },
  noodles: { draw: noodleBowl, moods: ["day"] },
  cake: { draw: cake, moods: ["day"] },
  desk: { draw: desk, moods: ["day", "dawn", "golden"] },
  classroom: { draw: classroom, moods: ["day"] },
} satisfies Record<string, Scene>;
export type PhotoScene = keyof typeof SCENES;
export const PHOTO_SCENES = Object.keys(SCENES) as PhotoScene[];

/** Even seeds are landscape, odd ones portrait; the rest of the seed holds the scene and its variant. */
export const photoSeed = (scene: PhotoScene, variant: number, portrait: boolean): number => (variant * PHOTO_SCENES.length + PHOTO_SCENES.indexOf(scene)) * 2 + (portrait ? 1 : 0);
export const describePhoto = (seed: number): { scene: PhotoScene; width: number; height: number; alt: string } => {
  const index = Math.floor(seed / 2);
  const scene = PHOTO_SCENES[index % PHOTO_SCENES.length];
  const [width, height] = seed % 2 ? [900, 1200] : [1200, 900];
  const alts = altTexts.photos[scene];
  return { scene, width, height, alt: alts[Math.floor(index / PHOTO_SCENES.length) % alts.length] };
};
export const drawPhoto = (seed: number): string => {
  const { scene, width, height } = describePhoto(seed);
  const random = createRandom(`photo:${seed}`);
  const { draw, moods } = SCENES[scene] as Scene;
  const mood: Mood = MOODS[random.pick(moods)];
  return svg(width, height, draw({ w: width, h: height, random, mood }));
};
