import type { Database } from "bun:sqlite";
import type { ListingCondition } from "rukun-contract";
import { PRODUCT_KINDS, type ProductKind } from "../src/contexts/media/generated/listing.ts";
import { listingPicture } from "../src/contexts/media/generated/pictures.ts";
import type { Random } from "../src/contexts/media/generated/random.ts";
import { DAY, recently } from "./clock.ts";
import type { Friendships } from "./friendships.ts";
import { inserter } from "./insert.ts";
import type { MediaLibrary } from "./media.ts";
import { DEMO_ID, type Person } from "./people.ts";
import { slotsOf } from "./posts.ts";
import { DEMO_LISTINGS, LISTING_CLOSINGS, LISTING_IDEAS } from "./text/listings.ts";
import { fill } from "./text/spin.ts";

const LISTINGS = 700;
const VARIANTS_PER_PRODUCT = 140;
const ALWAYS_NEW = new Set<ProductKind>(["cookies", "plant"]);
const PROPERTY = new Set<ProductKind>(["house", "twoStorey", "room", "land"]);

/** Prices people would write by hand: 85.000, 1.350.000, 285.000.000. */
const roundPrice = (rupiah: number): number => {
  const step = rupiah < 200_000 ? 5_000 : rupiah < 2_000_000 ? 25_000 : rupiah < 20_000_000 ? 100_000 : 5_000_000;
  return Math.round(rupiah / step) * step;
};

export const seedListings = (db: Database, random: Random, now: number, people: Person[], friends: Friendships, media: MediaLibrary): void => {
  const insert = inserter(db, "listings", ["id", "seller_id", "title", "description", "price", "city", "category", "condition", "is_sold", "created_at"]);
  const attach = inserter(db, "listing_media", ["listing_id", "position", "media_id"]);

  // Pictures of the same product and color, so several photos of one listing show the same thing.
  const looks = new Map(PRODUCT_KINDS.map((kind) => {
    const byColor = Map.groupBy(Array.from({ length: VARIANTS_PER_PRODUCT }, (_, v) => listingPicture(kind, v)), (p) => p.colorName);
    return [kind, [...byColor.values()]] as const;
  }));
  const kinds = [...DEMO_LISTINGS, ...random.shuffle(Array.from({ length: LISTINGS - DEMO_LISTINGS.length }, (_, i) => PRODUCT_KINDS[i % PRODUCT_KINDS.length]))];
  const demoTurns = new Map(random.sample(Array.from({ length: 200 }, (_, i) => LISTINGS - 1 - i), DEMO_LISTINGS.length).map((index, i) => [index, DEMO_LISTINGS[i]]));
  const rest = kinds.slice(DEMO_LISTINGS.length);
  const times = Array.from({ length: LISTINGS }, () => recently(random, now, 100 * DAY, 1.7)).sort((a, b) => a - b);

  times.forEach((at, index) => {
    const id = index + 1;
    const demoKind = demoTurns.get(index);
    const kind = demoKind ?? rest.pop()!;
    const seller = people[demoKind ? DEMO_ID - 1 : random.int(1, people.length - 1)];
    const idea = LISTING_IDEAS[kind];
    const pictures = random.pick(looks.get(kind)!);
    const slots = { ...slotsOf(random, seller, at, people, friends), color: pictures[0].colorName };
    const condition: ListingCondition = ALWAYS_NEW.has(kind) ? "new" : PROPERTY.has(kind) ? "good" : random.weighted([["new", 8], ["like_new", 34], ["good", 42], ["fair", 16]]);
    const [low, high] = idea.price;
    const price = roundPrice((low + (high - low) * random.next() ** 1.5) * 1000);
    const description = [random.pick(idea.details), random.pick(LISTING_CLOSINGS)].filter(Boolean).join("\n\n");
    insert(id, seller.id, fill(random.pick(idea.titles), random, slots), fill(description, random, slots), price, seller.city.name, pictures[0].category, condition, !demoKind && random.chance(0.14) ? 1 : 0, at);
    random.sample(pictures, random.weighted([[1, 45], [2, 30], [3, 17], [4, 8]])).forEach((picture, position) => attach(id, position, media.add(seller.id, picture, at)));
  });
};
