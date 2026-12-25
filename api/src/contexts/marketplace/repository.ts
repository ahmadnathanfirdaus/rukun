import type { Database } from "bun:sqlite";
import type { ListingCategory, ListingCondition, ListingSort, MediaItem, NewListing } from "rukun-contract";
import type { Cursor } from "../../shared/http/cursor.ts";
import { MEDIA_COLUMNS, toMediaItem, type MediaRow } from "../../shared/media.ts";

export interface ListingRow {
  id: number;
  sellerId: number;
  title: string;
  description: string;
  price: number;
  city: string;
  category: ListingCategory;
  condition: ListingCondition;
  isSold: number;
  createdAt: number;
  coverUrl: string | null;
}
export interface ListingSearch {
  /** Part of the title, in the person's own words. */
  title: string | null;
  category: ListingCategory | null;
  /** Any of these; empty for all. */
  conditions: ListingCondition[];
  minPrice: number | null;
  maxPrice: number | null;
  /** Limits the search to one seller and includes what they already sold. */
  sellerId: number | null;
}
/** A numbered page of what one person sells. */
export interface OwnListings {
  sellerId: number;
  title: string | null;
  /** null for both. */
  isSold: boolean | null;
  sort: ListingSort;
  direction: "asc" | "desc";
  page: number;
  pageSize: number;
}
const SORT_COLUMNS: Record<ListingSort, string> = { created: "l.created_at", price: "l.price", title: "l.title COLLATE NOCASE" };
const OWN = `l.seller_id = $sellerId AND ($isSold IS NULL OR l.is_sold = $isSold) AND ($pattern IS NULL OR l.title LIKE $pattern ESCAPE '\\')`;

const SELECT = `
  SELECT l.id, l.seller_id AS sellerId, l.title, l.description, l.price, l.city, l.category, l.condition, l.is_sold AS isSold,
    l.created_at AS createdAt,
    (SELECT m.url FROM listing_media lm JOIN media m ON m.id = lm.media_id WHERE lm.listing_id = l.id ORDER BY lm.position LIMIT 1) AS coverUrl
  FROM listings l`;

/** Makes % and _ in a search ordinary characters. */
const toPattern = (text: string): string => `%${text.replace(/[\\%_]/g, "\\$&")}%`;

export const createListingRepository = (db: Database) => ({
  search: (search: ListingSearch, cursor: Cursor | null, limit: number): ListingRow[] => {
    const { title, category, conditions, minPrice, maxPrice, sellerId } = search;
    // Only what is asked for, because SQLite cannot use an index for "this, or no filter at all".
    const wanted: [condition: string, values: Record<string, string | number>][] = [["(l.created_at, l.id) < ($at, $id)", { at: cursor?.at ?? Number.MAX_SAFE_INTEGER, id: cursor?.id ?? 0 }]];
    wanted.push(sellerId === null ? ["l.is_sold = 0", {}] : ["l.seller_id = $sellerId", { sellerId }]);
    if (category) wanted.push(["l.category = $category", { category }]);
    if (conditions.length) wanted.push(["l.condition IN (SELECT value FROM json_each($conditions))", { conditions: JSON.stringify(conditions) }]);
    if (title !== null) wanted.push(["l.title LIKE $pattern ESCAPE '\\'", { pattern: toPattern(title) }]);
    if (minPrice !== null) wanted.push(["l.price >= $minPrice", { minPrice }]);
    if (maxPrice !== null) wanted.push(["l.price <= $maxPrice", { maxPrice }]);
    return db.query<ListingRow, Record<string, string | number>>(`
      ${SELECT} WHERE ${wanted.map(([condition]) => condition).join(" AND ")} ORDER BY l.created_at DESC, l.id DESC LIMIT $limit
    `).all(Object.assign({ limit }, ...wanted.map(([, values]) => values)));
  },
  /** Listings that compare equal are ordered by id, so that none shows up on two pages. */
  own: ({ sellerId, title, isSold, sort, direction, page, pageSize }: OwnListings): { rows: ListingRow[]; total: number } => {
    const filter = { sellerId, isSold: isSold === null ? null : Number(isSold), pattern: title === null ? null : toPattern(title) };
    const order = direction === "asc" ? "ASC" : "DESC";
    return {
      total: db.query<{ total: number }, Record<string, string | number | null>>(`SELECT count(*) AS total FROM listings l WHERE ${OWN}`).get(filter)!.total,
      rows: db.query<ListingRow, Record<string, string | number | null>>(`
        ${SELECT} WHERE ${OWN} ORDER BY ${SORT_COLUMNS[sort]} ${order}, l.id ${order} LIMIT $limit OFFSET $offset
      `).all({ ...filter, limit: pageSize, offset: (page - 1) * pageSize }),
    };
  },
  find: (id: number): ListingRow | null => db.query<ListingRow, [number]>(`${SELECT} WHERE l.id = ?`).get(id),
  media: (id: number): MediaItem[] =>
    db.query<MediaRow, [number]>(`
      SELECT ${MEDIA_COLUMNS} FROM listing_media lm JOIN media m ON m.id = lm.media_id
      WHERE lm.listing_id = ? ORDER BY lm.position
    `).all(id).map(toMediaItem),
  countOwnImages: (ownerId: number, ids: number[]): number =>
    db.query<{ count: number }, [number, string]>(`
      SELECT count(*) AS count FROM media WHERE owner_id = ? AND kind = 'image' AND id IN (SELECT value FROM json_each(?))
    `).get(ownerId, JSON.stringify(ids))!.count,

  create: db.transaction(({ mediaIds, ...listing }: NewListing & { sellerId: number; now: number }): number => {
    const { id } = db.query<{ id: number }, Record<string, string | number>>(`
      INSERT INTO listings (seller_id, title, description, price, city, category, condition, created_at)
      VALUES ($sellerId, $title, $description, $price, $city, $category, $condition, $now) RETURNING id
    `).get({ ...listing })!;
    const attach = db.query("INSERT INTO listing_media (listing_id, position, media_id) VALUES (?, ?, ?)");
    mediaIds.forEach((mediaId, position) => attach.run(id, position, mediaId));
    return id;
  }),
  /** Whose these are. Listings that do not exist are left out. */
  owners: (ids: number[]): { id: number; sellerId: number }[] =>
    db.query<{ id: number; sellerId: number }, [string]>(`
      SELECT id, seller_id AS sellerId FROM listings WHERE id IN (SELECT value FROM json_each(?)) ORDER BY id
    `).all(JSON.stringify(ids)),
  mediaUrls: (ids: number[]): string[] =>
    db.query<{ url: string }, [string]>(`
      SELECT DISTINCT m.url FROM listing_media lm JOIN media m ON m.id = lm.media_id WHERE lm.listing_id IN (SELECT value FROM json_each(?))
    `).all(JSON.stringify(ids)).map((r) => r.url),
  setSold: (ids: number[], isSold: boolean): void => {
    db.query("UPDATE listings SET is_sold = ? WHERE id IN (SELECT value FROM json_each(?))").run(Number(isSold), JSON.stringify(ids));
  },
  remove: (ids: number[]): void => {
    db.query("DELETE FROM listings WHERE id IN (SELECT value FROM json_each(?))").run(JSON.stringify(ids));
  },
});
export type ListingRepository = ReturnType<typeof createListingRepository>;
