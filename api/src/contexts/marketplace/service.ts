import type { Database } from "bun:sqlite";
import type { ChangedListings, Listing, ListingCategory, ListingCondition, ListingSummary, NumberedPage, Page } from "rukun-contract";
import type { AppEvents } from "../../shared/app-events.ts";
import { toPage, type Cursor } from "../../shared/http/cursor.ts";
import { Forbidden, NotFound } from "../../shared/http/errors.ts";
import { loadPeople } from "../../shared/people.ts";
import { createReader } from "../../shared/validation.ts";
import type { ListingRepository, ListingRow, ListingSearch, OwnListings } from "./repository.ts";

export const CATEGORIES: ListingCategory[] = ["vehicles", "electronics", "home", "fashion", "hobbies", "family", "property", "other"];
export const CONDITIONS: ListingCondition[] = ["new", "like_new", "good", "fair"];
const MAX_PRICE = 100_000_000_000;
const MAX_PICTURES = 8;

interface Dependencies {
  db: Database;
  repository: ListingRepository;
  events: AppEvents;
  now: () => number;
}

const toSummary = (row: ListingRow): ListingSummary => ({
  id: row.id, title: row.title, price: row.price, city: row.city, category: row.category,
  coverUrl: row.coverUrl ?? "",
  isSold: Boolean(row.isSold),
  createdAt: new Date(row.createdAt).toISOString(),
});

export const createListingService = ({ db, repository, events, now }: Dependencies) => {
  const toListing = (row: ListingRow, viewerId: number): Listing => ({
    ...toSummary(row),
    description: row.description,
    condition: row.condition,
    media: repository.media(row.id),
    seller: loadPeople(db, [row.sellerId]).get(row.sellerId)!,
    isMine: row.sellerId === viewerId,
  });
  const find = (viewerId: number, id: number): Listing => {
    const row = repository.find(id);
    if (!row) throw new NotFound();
    return toListing(row, viewerId);
  };
  const requireMine = (viewerId: number, id: number): Listing => {
    const listing = find(viewerId, id);
    if (!listing.isMine) throw new Forbidden();
    return listing;
  };

  /** Those that still exist. One that belongs to somebody else stops everything. */
  const requireAllMine = (viewerId: number, ids: number[]): number[] => {
    const found = repository.owners(ids);
    if (found.some((l) => l.sellerId !== viewerId)) throw new Forbidden();
    return found.map((l) => l.id);
  };
  const readSold = (body: Record<string, unknown>): boolean => {
    const input = createReader(body);
    if (body.isSold == null) input.fail("isSold", "required");
    else if (typeof body.isSold !== "boolean") input.fail("isSold", "invalid");
    input.done();
    return body.isSold === true;
  };
  const removeAll = (ids: number[]): void => {
    const urls = repository.mediaUrls(ids);
    repository.remove(ids);
    events.emit({ type: "media.released", urls });
  };

  return {
    find,
    search: (search: ListingSearch, cursor: Cursor | null, limit: number): Page<ListingSummary> =>
      toPage(
        repository.search(search, cursor, limit + 1), limit,
        (r) => ({ at: r.createdAt, id: r.id }),
        (rows) => rows.map(toSummary),
      ),
    /** A page past the end is empty, but still tells how many there are. */
    own: (search: OwnListings): NumberedPage<ListingSummary> => {
      const { rows, total } = repository.own(search);
      return { items: rows.map(toSummary), page: search.page, pageSize: search.pageSize, totalItems: total };
    },
    create: (viewerId: number, body: Record<string, unknown>): Listing => {
      const input = createReader(body);
      const title = input.text("title", { max: 120, min: 3 });
      const description = input.text("description", { max: 5000, optional: true });
      const city = input.text("city", { max: 80 });
      const category = input.oneOf("category", CATEGORIES);
      const condition = input.oneOf("condition", CONDITIONS);
      const price = body.price;
      if (price == null) input.fail("price", "required");
      else if (!Number.isInteger(price) || (price as number) < 0 || (price as number) > MAX_PRICE) input.fail("price", "invalid");
      const mediaIds = input.ids("mediaIds", MAX_PICTURES);
      if (!mediaIds.length) input.fail("mediaIds", "required");
      else if (repository.countOwnImages(viewerId, mediaIds) !== mediaIds.length) input.fail("mediaIds", "invalid");
      input.done();

      const id = repository.create({
        title, description, city, category, condition, mediaIds, price: price as number, sellerId: viewerId, now: now(),
      });
      return find(viewerId, id);
    },
    update: (viewerId: number, id: number, body: Record<string, unknown>): Listing => {
      requireMine(viewerId, id);
      repository.setSold([id], readSold(body));
      return find(viewerId, id);
    },
    /** Returns what was removed. */
    remove: (viewerId: number, id: number): Listing => {
      const listing = requireMine(viewerId, id);
      removeAll([id]);
      return listing;
    },
    updateMany: (viewerId: number, ids: number[], body: Record<string, unknown>): ChangedListings => {
      const mine = requireAllMine(viewerId, ids);
      repository.setSold(mine, readSold(body));
      return { ids: mine };
    },
    removeMany: (viewerId: number, ids: number[]): ChangedListings => {
      const mine = requireAllMine(viewerId, ids);
      removeAll(mine);
      return { ids: mine };
    },
  };
};
export type ListingService = ReturnType<typeof createListingService>;
