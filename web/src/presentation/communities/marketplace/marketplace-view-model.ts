import { Pager, ViewModel, mutableStateOf, type State } from "compose-typescript";
import type { ListingSummary } from "rukun-contract";
import { NO_FILTER, listingAddress, type ListingFilter } from "../../../domain/communities/marketplace/listing-filter.ts";
import { parsePrice, type ListingRepository } from "../../../domain/communities/marketplace/listing.ts";
import { toStops, withStops, type PriceRange, type StopRange } from "../../../domain/communities/marketplace/price-scale.ts";
import { TypingPause } from "../typing-pause.ts";

/** What is typed in the search and price fields, before it reaches the address. */
export interface FilterDraft {
  query: string;
  /** Digits only, like maxPrice. */
  minPrice: string;
  maxPrice: string;
}
export type PriceProblem = "market_price_too_high" | "market_price_swapped";

const toDigits = (price: number | null): string => (price === null ? "" : String(price));
const toDraft = ({ query, minPrice, maxPrice }: ListingFilter): FilterDraft =>
  ({ query, minPrice: toDigits(minPrice), maxPrice: toDigits(maxPrice) });

/** The address decides what is shown. Typing changes the address after a short pause. */
export class MarketplaceViewModel extends ViewModel {
  private readonly active;
  private readonly found;
  private readonly typed;
  private readonly typing: TypingPause;

  constructor(
    private readonly listings: ListingRepository,
    filter: ListingFilter,
    private readonly changeAddress: (address: string) => void,
  ) {
    super();
    this.active = mutableStateOf(filter);
    this.typed = mutableStateOf(toDraft(filter));
    this.found = mutableStateOf(this.search(filter));
    this.typing = new TypingPause(this.viewModelScope, () => this.apply());
  }

  get filter(): State<ListingFilter> { return this.active; }
  get results(): State<Pager<ListingSummary>> { return this.found; }
  get draft(): State<FilterDraft> { return this.typed; }

  /** null while both prices make sense. */
  get priceProblem(): PriceProblem | null {
    const { minPrice: from, maxPrice: to } = this.typed.value;
    const { minPrice, maxPrice } = this.prices;
    if ((from && minPrice === null) || (to && maxPrice === null)) return "market_price_too_high";
    return minPrice !== null && maxPrice !== null && minPrice > maxPrice ? "market_price_swapped" : null;
  }

  /** Follows the address: links, the back button, and what was typed here. */
  show(filter: ListingFilter): void {
    if (listingAddress(filter) === listingAddress(this.active.value)) return;
    this.typing.cancel();
    // Keep the text as typed when it already means the same, so the cursor and a trailing space stay put.
    if (listingAddress(filter) !== listingAddress(this.withDraft(filter))) this.typed.value = toDraft(filter);
    this.active.value = filter;
    this.found.value = this.search(filter);
  }

  edit(change: Partial<FilterDraft>): void {
    this.typed.value = { ...this.typed.value, ...change };
    this.typing.restart();
  }
  /** The prices as positions of the slider. */
  get stops(): StopRange { return toStops(this.prices); }
  /** Follows the slider. Searching waits for apply(), once it is let go. */
  slide(stops: StopRange): void {
    this.typing.cancel();
    const { minPrice, maxPrice } = withStops(this.prices, stops);
    this.typed.value = { ...this.typed.value, minPrice: toDigits(minPrice), maxPrice: toDigits(maxPrice) };
  }
  /** Right away, e.g. after pressing Enter. */
  apply(): void {
    this.typing.cancel();
    if (this.priceProblem) return;
    const address = listingAddress(this.withDraft(this.active.value));
    if (address !== listingAddress(this.active.value)) this.changeAddress(address);
  }
  clearFilters(): void {
    this.typing.cancel();
    this.typed.value = toDraft(NO_FILTER);
    this.changeAddress(listingAddress(NO_FILTER));
  }

  private get prices(): PriceRange {
    const { minPrice, maxPrice } = this.typed.value;
    return { minPrice: parsePrice(minPrice), maxPrice: parsePrice(maxPrice) };
  }
  private withDraft(filter: ListingFilter): ListingFilter {
    return { ...filter, ...this.prices, query: this.typed.value.query.trim() };
  }
  private search(filter: ListingFilter): Pager<ListingSummary> {
    return new Pager({
      scope: this.viewModelScope, source: (cursor, signal) => this.listings.search(filter, cursor, signal), itemKey: (l) => l.id,
      // Two lines of the widest grid.
      prefetchDistance: 8,
    });
  }
}
