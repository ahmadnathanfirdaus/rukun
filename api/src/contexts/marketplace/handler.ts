import type { ListingCategory, ListingCondition, ListingSort } from "rukun-contract";
import { parseCursor, parseLimit } from "../../shared/http/cursor.ts";
import { idParam, Reply, type Routes } from "../../shared/http/endpoint.ts";
import { ValidationFailed } from "../../shared/http/errors.ts";
import type { ListingSearch, OwnListings } from "./repository.ts";
import { CATEGORIES, CONDITIONS, type ListingService } from "./service.ts";

const readPrice = (query: URLSearchParams, name: "minPrice" | "maxPrice"): number | null => {
  const text = query.get(name)?.trim();
  if (!text) return null;
  if (!/^\d{1,15}$/.test(text)) throw new ValidationFailed({ [name]: "invalid" });
  return Number(text);
};
const readCategory = (query: URLSearchParams): ListingCategory | null => {
  const text = query.get("category");
  if (!text) return null;
  const category = CATEGORIES.find((c) => c === text);
  if (!category) throw new ValidationFailed({ category: "invalid" });
  return category;
};
/** "new,like_new" */
const readConditions = (query: URLSearchParams): ListingCondition[] => {
  const wanted = new Set(query.get("condition")?.split(",").filter(Boolean));
  const conditions = CONDITIONS.filter((c) => wanted.has(c));
  if (conditions.length !== wanted.size) throw new ValidationFailed({ condition: "invalid" });
  return conditions;
};
const MAX_IDS = 100;
/** "3,8,12" */
const readIds = (query: URLSearchParams): number[] => {
  const ids = (query.get("ids") ?? "").split(",").filter(Boolean);
  if (!ids.length) throw new ValidationFailed({ ids: "required" });
  if (ids.length > MAX_IDS) throw new ValidationFailed({ ids: "too_long" });
  if (ids.some((id) => !/^[1-9]\d{0,14}$/.test(id))) throw new ValidationFailed({ ids: "invalid" });
  return [...new Set(ids.map(Number))];
};
/** One of the options; the first when it was left out. */
const readOption = <T extends string>(query: URLSearchParams, name: string, options: readonly [T, ...T[]]): T => {
  const text = query.get(name);
  if (!text) return options[0];
  const option = options.find((o) => o === text);
  if (!option) throw new ValidationFailed({ [name]: "invalid" });
  return option;
};
const readPage = (query: URLSearchParams): number => {
  const text = query.get("page") || "1";
  if (!/^[1-9]\d{0,6}$/.test(text)) throw new ValidationFailed({ page: "invalid" });
  return Number(text);
};
const readOwn = (query: URLSearchParams, viewerId: number): OwnListings => {
  const sort = readOption<ListingSort>(query, "sort", ["created", "price", "title"]);
  const status = readOption(query, "status", ["all", "available", "sold"]);
  return {
    sellerId: viewerId, sort,
    title: query.get("query")?.trim() || null,
    isSold: status === "all" ? null : status === "sold",
    // Newest first, but the cheapest and the start of the alphabet first.
    direction: readOption(query, "direction", sort === "created" ? ["desc", "asc"] : ["asc", "desc"]),
    page: readPage(query),
    pageSize: parseLimit(query.get("pageSize"), 20, 100),
  };
};
const readSearch = (query: URLSearchParams, viewerId: number): ListingSearch => ({
  title: query.get("query")?.trim() || null,
  category: readCategory(query),
  conditions: readConditions(query),
  minPrice: readPrice(query, "minPrice"),
  maxPrice: readPrice(query, "maxPrice"),
  sellerId: query.get("mine") === "1" ? viewerId : null,
});

export const listingRoutes = (service: ListingService): Routes => ({
  "GET /api/listings": ({ viewerId, query }) =>
    service.search(readSearch(query, viewerId), parseCursor(query.get("cursor")), parseLimit(query.get("limit"), 20)),
  "GET /api/listings/mine": ({ viewerId, query }) => service.own(readOwn(query, viewerId)),
  "POST /api/listings": async ({ viewerId, json }) => new Reply(201, service.create(viewerId, await json())),
  "PATCH /api/listings": async ({ viewerId, query, json }) => service.updateMany(viewerId, readIds(query), await json()),
  "DELETE /api/listings": ({ viewerId, query }) => service.removeMany(viewerId, readIds(query)),
  "GET /api/listings/:id": ({ viewerId, params }) => service.find(viewerId, idParam(params)),
  "PATCH /api/listings/:id": async ({ viewerId, params, json }) => service.update(viewerId, idParam(params), await json()),
  "DELETE /api/listings/:id": ({ viewerId, params }) => service.remove(viewerId, idParam(params)),
});
