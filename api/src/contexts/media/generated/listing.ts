import type { ListingCategory } from "rukun-contract";
import { formatText } from "../../../shared/format-text.ts";
import altTexts from "./alt-texts.json";
import { darker, ellipse, lighter, at, circle, mix, path, rect, svg } from "./drawing/svg.ts";
import type { Draw } from "./props/draw.ts";
import { camera, fan, headphones, laptop, phone, speaker, television } from "./props/gadgets.ts";
import { armchair, bookshelf, box, cookieJar, cookware, floorLamp, potted, riceCooker, sofa, toolbox, woodTable } from "./props/household.ts";
import { aquarium, blocks, bookStack, chess, crib, footballKit, guitar, stroller, teddy, tentKit } from "./props/leisure.ts";
import { boardingRoom, landPlot, smallHouse, twoStoreyHouse } from "./props/property.ts";
import { bicycle, car, scooter } from "./props/transport.ts";
import { backpack, batikShirt, dress, handbag, jacket, sneakers, watch } from "./props/wear.ts";
import { createRandom } from "./random.ts";

interface Product {
  category: ListingCategory;
  draw: Draw;
  /** false when naming a color would be odd, such as for land. */
  colored?: boolean;
}
/** Order matters: it is part of every seed. Add new products at the end. */
const PRODUCTS = {
  scooter: { category: "vehicles", draw: scooter },
  car: { category: "vehicles", draw: car },
  bicycle: { category: "vehicles", draw: bicycle },
  phone: { category: "electronics", draw: phone },
  laptop: { category: "electronics", draw: laptop, colored: false },
  television: { category: "electronics", draw: television, colored: false },
  headphones: { category: "electronics", draw: headphones },
  camera: { category: "electronics", draw: camera },
  speaker: { category: "electronics", draw: speaker },
  fan: { category: "electronics", draw: fan },
  armchair: { category: "home", draw: armchair },
  sofa: { category: "home", draw: sofa },
  lamp: { category: "home", draw: floorLamp },
  table: { category: "home", draw: woodTable, colored: false },
  riceCooker: { category: "home", draw: riceCooker },
  bookshelf: { category: "home", draw: bookshelf, colored: false },
  cookware: { category: "home", draw: cookware },
  batik: { category: "fashion", draw: batikShirt },
  jacket: { category: "fashion", draw: jacket },
  dress: { category: "fashion", draw: dress },
  sneakers: { category: "fashion", draw: sneakers },
  handbag: { category: "fashion", draw: handbag },
  backpack: { category: "fashion", draw: backpack },
  watch: { category: "fashion", draw: watch },
  guitar: { category: "hobbies", draw: guitar },
  footballKit: { category: "hobbies", draw: footballKit },
  aquarium: { category: "hobbies", draw: aquarium, colored: false },
  books: { category: "hobbies", draw: bookStack, colored: false },
  tent: { category: "hobbies", draw: tentKit },
  chess: { category: "hobbies", draw: chess, colored: false },
  stroller: { category: "family", draw: stroller },
  teddy: { category: "family", draw: teddy },
  blocks: { category: "family", draw: blocks, colored: false },
  crib: { category: "family", draw: crib, colored: false },
  house: { category: "property", draw: smallHouse, colored: false },
  twoStorey: { category: "property", draw: twoStoreyHouse, colored: false },
  room: { category: "property", draw: boardingRoom, colored: false },
  land: { category: "property", draw: landPlot, colored: false },
  plant: { category: "other", draw: potted, colored: false },
  toolbox: { category: "other", draw: toolbox },
  cookies: { category: "other", draw: cookieJar, colored: false },
  box: { category: "other", draw: box, colored: false },
} satisfies Record<string, Product>;
export type ProductKind = keyof typeof PRODUCTS;
export const PRODUCT_KINDS = Object.keys(PRODUCTS) as ProductKind[];

const COLORS = [["red", "#d9483b"], ["blue", "#2f6fa3"], ["green", "#3d8b5c"], ["yellow", "#e8ab35"], ["purple", "#84609c"], ["teal", "#2a8f98"], ["brown", "#9a6242"], ["pink", "#e08b9b"], ["gray", "#7a8194"]] as const;

const read = (seed: number) => {
  const random = createRandom(`listing:${seed}`);
  const [colorKey, color] = random.pick(COLORS);
  const colorName = altTexts.colors[colorKey];
  const kind = PRODUCT_KINDS[seed % PRODUCT_KINDS.length];
  return { random, colorName, color, kind, product: PRODUCTS[kind] as Product };
};
export const listingSeed = (kind: ProductKind, variant: number): number => variant * PRODUCT_KINDS.length + PRODUCT_KINDS.indexOf(kind);
/** The color is shown in the picture, so titles and descriptions can mention it. */
export const describeListing = (seed: number): { kind: ProductKind; category: ListingCategory; colorName: string; alt: string } => {
  const { kind, product, colorName } = read(seed);
  const noun = altTexts.products[kind];
  return { kind, category: product.category, colorName, alt: product.colored === false ? noun : formatText(altTexts.coloredProduct, noun, colorName) };
};

const WALLS = ["#f7e3c8", "#dcebe5", "#e4e1f1", "#f8dcd2", "#e2ecf4", "#f4ecd0"] as const;
export const drawListing = (seed: number): string => {
  const { random, color, product } = read(seed);
  const wall = random.pick(WALLS);
  const floor = mix(wall, "#b98a62", 0.32);
  const scene = random.pick([
    () => circle(450, 400, 330, lighter(wall, 0.55)),
    () => path("M150 700V360A300 300 0 0 1 750 360V700Z", lighter(wall, 0.5)),
    () => path("M0 0H380L760 690H300Z", "#ffffff", 'opacity=".35"') + path("M470 0H560L900 620V690H850Z", "#ffffff", 'opacity=".3"'),
    () => rect(110, 120, 680, 420, lighter(wall, 0.45), 40),
  ])();
  return svg(900, 900, rect(0, 0, 900, 900, wall) + scene + rect(0, 686, 900, 214, floor) + rect(0, 686, 900, 9, darker(floor, 0.12)) + ellipse(462, 768, 330, 30, darker(floor, 0.5), 'opacity=".28"') + at(450, 766, product.draw(color, random), 1.12));
};
