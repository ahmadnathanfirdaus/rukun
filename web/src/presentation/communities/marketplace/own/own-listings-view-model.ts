import { ViewModel, mutableStateOf, pageCountOf, type Job, type State } from "compose-typescript";
import type { ListingSummary, NumberedPage } from "rukun-contract";
import type { ListingRepository } from "../../../../domain/communities/marketplace/listing.ts";
import type { ListingStatus, OwnListingsQuery } from "../../../../domain/communities/marketplace/own-listings.ts";
import type { QueryChange } from "../../navigation.ts";
import type { Notify } from "../../notices.ts";
import { OptimisticUpdates } from "../../optimistic-updates.ts";
import { TypingPause } from "../../typing-pause.ts";

export type TableStatus = "loading" | "ready" | "failed";

/** Rows chosen in the table. With `isAll` it is everything that matches, also on pages that were never loaded. */
export interface ChosenListings {
  keys: readonly (string | number)[];
  isAll: boolean;
  clear: () => void;
}
/** Waits for an answer to "delete this?". `title` is there for a single listing. */
interface Removal {
  count: number;
  title?: string;
  find: (signal: AbortSignal) => Promise<ListingSummary[]>;
  onRemoved?: () => void;
}
export interface OwnListingsOptions {
  listings: ListingRepository;
  notify: Notify;
  changeAddress: (change: QueryChange) => void;
  saveFile: (file: Blob, name: string) => void;
}

/** The most the server puts on one page. */
const LARGEST_PAGE = 100;

/** The table of what the viewer sells. The address decides which page, order, and filters are shown. */
export class OwnListingsViewModel extends ViewModel {
  private readonly shown = mutableStateOf<NumberedPage<ListingSummary> | null>(null);
  private readonly phase = mutableStateOf<TableStatus>("loading");
  private readonly typed = mutableStateOf("");
  private readonly chosen = mutableStateOf<Removal | null>(null);
  private readonly isWorking = mutableStateOf(false);
  /** Everything that was on a page so far, because rows stay chosen while others are shown. */
  private readonly seen = new Map<number, ListingSummary>();
  private readonly sold: OptimisticUpdates<ListingSummary, boolean>;
  private readonly typing: TypingPause;
  private query: OwnListingsQuery | null = null;
  private request: Job | null = null;

  constructor(private readonly options: OwnListingsOptions) {
    super();
    const { listings, notify } = options;
    this.typing = new TypingPause(this.viewModelScope, () => this.search());
    this.sold = new OptimisticUpdates({
      preview: (listing, isSold) => ({ ...listing, isSold }),
      send: async (listing, isSold) => {
        const saved = await listings.setSold(listing.id, isSold);
        // It may belong in another list now, or in this one again.
        if (this.query?.status !== "all") this.load();
        return saved;
      },
      show: (listing) => this.replace(listing),
      onFailed: () => notify("action_failed"),
    });
  }

  /** null before the first answer, and when loading failed. Old rows stay while others load. */
  get page(): State<NumberedPage<ListingSummary> | null> { return this.shown; }
  get status(): State<TableStatus> { return this.phase; }
  /** What is typed in the search field, before it reaches the address. */
  get draft(): State<string> { return this.typed; }
  get deleting(): State<Removal | null> { return this.chosen; }
  /** Several listings are being changed, deleted, or written to a file. */
  get isBusy(): State<boolean> { return this.isWorking; }

  /** Follows the address. */
  show(query: OwnListingsQuery): void {
    // A trailing space means the same, so the cursor stays put.
    if (query.query !== this.typed.value.trim()) this.typed.value = query.query;
    this.query = query;
    this.load();
  }
  retry(): void {
    this.load();
  }

  edit(text: string): void {
    this.typed.value = text;
    this.typing.restart();
  }
  /** Right away, e.g. after pressing Enter. */
  search(): void {
    this.typing.cancel();
    const query = this.typed.value.trim();
    if (query !== this.query?.query) this.options.changeAddress({ query: query || null, page: null });
  }
  filterBy(status: ListingStatus): void {
    if (status !== this.query?.status) this.options.changeAddress({ status: status === "all" ? null : status, page: null });
  }
  clearFilters(): void {
    this.typing.cancel();
    this.typed.value = "";
    this.options.changeAddress({ query: null, status: null, page: null });
  }

  setSold(listing: ListingSummary, isSold: boolean): void {
    this.sold.apply(listing, isSold);
    this.options.notify(isSold ? "listing_now_sold" : "listing_now_available", () => this.sold.apply({ ...listing, isSold }, !isSold));
  }

  /** Not optimistic: some of them may be on pages that are not here. */
  setAllSold(chosen: ChosenListings, isSold: boolean): void {
    this.work(async (signal) => {
      const ids = (await this.find(chosen, signal)).filter((l) => l.isSold !== isSold).map((l) => l.id);
      if (ids.length) await this.options.listings.setAllSold(ids, isSold);
      if (signal.aborted) return;
      chosen.clear();
      const undo = () => this.work(() => this.options.listings.setAllSold(ids, !isSold));
      this.options.notify(isSold ? "listings_now_sold" : "listings_now_available", ids.length ? undo : undefined);
    });
  }

  askToDelete(listing: ListingSummary): void {
    this.chosen.value = { count: 1, title: listing.title, find: async () => [listing] };
  }
  askToDeleteAll(chosen: ChosenListings): void {
    const only = !chosen.isAll && chosen.keys.length === 1 ? this.seen.get(Number(chosen.keys[0])) : undefined;
    this.chosen.value = {
      title: only?.title, count: chosen.isAll ? this.shown.value?.totalItems ?? 0 : chosen.keys.length, find: (signal) => this.find(chosen, signal), onRemoved: chosen.clear,
    };
  }
  keep(): void {
    this.chosen.value = null;
  }
  /** Not optimistic: nothing can bring a deleted listing back. */
  remove(): void {
    const removal = this.chosen.value;
    if (!removal) return;
    this.work(async (signal) => {
      const found = await removal.find(signal);
      await this.options.listings.removeAll(found.map((l) => l.id));
      if (signal.aborted) return;
      this.chosen.value = null;
      removal.onRemoved?.();
      this.options.notify(removal.title === undefined ? "listings_deleted" : "listing_deleted");
    });
  }

  /** A file with everything that matches, in the order of the table. */
  exportAll(toText: (rows: ListingSummary[]) => string, name: string): void {
    this.work(async (signal) => {
      const rows = await this.findAll(signal);
      if (!signal.aborted) this.options.saveFile(new Blob([toText(rows)], { type: "text/csv;charset=utf-8" }), name);
    }, false);
  }

  /** One thing at a time. Afterwards the page is loaded again, also when it failed: part of it may have been done. */
  private work(action: (signal: AbortSignal) => Promise<void>, changesRows = true): void {
    if (this.isWorking.value) return;
    this.isWorking.value = true;
    this.viewModelScope.launch(async (signal) => {
      const isDone = await action(signal).then(() => true, () => false);
      if (signal.aborted) return;
      this.isWorking.value = false;
      if (!isDone) this.options.notify("action_failed");
      if (changesRows) this.load();
    });
  }
  private async find(chosen: ChosenListings, signal: AbortSignal): Promise<ListingSummary[]> {
    return chosen.isAll ? this.findAll(signal) : chosen.keys.flatMap((id) => this.seen.get(Number(id)) ?? []);
  }
  private async findAll(signal: AbortSignal): Promise<ListingSummary[]> {
    const rows = new Map<number, ListingSummary>();
    for (let page = 1, last = 1; page <= last; page++) {
      const { items, totalItems, pageSize } = await this.options.listings.own({ ...this.query!, page, pageSize: LARGEST_PAGE }, signal);
      for (const listing of items) rows.set(listing.id, listing);
      last = pageCountOf(totalItems, pageSize);
    }
    return [...rows.values()];
  }

  private replace(listing: ListingSummary): void {
    this.seen.set(listing.id, listing);
    const page = this.shown.value;
    if (page) this.shown.value = { ...page, items: page.items.map((item) => (item.id === listing.id ? listing : item)) };
  }
  private load(): void {
    const { query } = this;
    if (!query) return;
    this.request?.cancel();
    this.phase.value = "loading";
    this.request = this.viewModelScope.launch(async (signal) => {
      try {
        const page = await this.options.listings.own(query, signal);
        if (signal.aborted) return;
        const last = pageCountOf(page.totalItems, page.pageSize);
        // The last row of the last page is gone, or the address is an old one.
        if (query.page > last) return this.options.changeAddress({ page: last > 1 ? String(last) : null });
        for (const listing of page.items) this.seen.set(listing.id, listing);
        this.shown.value = page;
        this.phase.value = "ready";
      } catch {
        if (signal.aborted) return;
        // The old rows would belong to another page or filter.
        this.shown.value = null;
        this.phase.value = "failed";
      }
    });
  }
}
