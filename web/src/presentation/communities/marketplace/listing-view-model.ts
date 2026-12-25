import { ViewModel, mutableStateOf, type State } from "compose-typescript";
import type { Listing } from "rukun-contract";
import type { ListingRepository } from "../../../domain/communities/marketplace/listing.ts";
import { Loaded } from "../loaded.ts";
import type { Notify } from "../notices.ts";
import { OptimisticUpdates } from "../optimistic-updates.ts";

/** One listing page. The listing is null when it does not exist. */
export class ListingViewModel extends ViewModel {
  readonly listing: Loaded<Listing | null>;
  readonly confirmingDelete = mutableStateOf(false);
  private readonly isDeleting = mutableStateOf(false);
  private readonly sold: OptimisticUpdates<Listing, boolean>;

  constructor(
    private readonly listings: ListingRepository,
    id: number,
    private readonly notify: Notify,
    private readonly onDeleted: () => void,
  ) {
    super();
    this.listing = new Loaded(this.viewModelScope, async (signal) => (Number.isSafeInteger(id) ? listings.find(id, signal) : null));
    this.sold = new OptimisticUpdates({
      preview: (listing, isSold) => ({ ...listing, isSold }),
      send: (listing, isSold) => listings.setSold(listing.id, isSold),
      show: (listing) => this.listing.update(() => listing),
      onFailed: () => notify("action_failed"),
    });
  }

  get deleting(): State<boolean> { return this.isDeleting; }

  setSold(listing: Listing, isSold: boolean): void {
    this.sold.apply(listing, isSold);
  }

  /** Not optimistic: the question stays until the listing is really gone. */
  remove(listing: Listing): void {
    if (this.isDeleting.value) return;
    this.isDeleting.value = true;
    this.viewModelScope.launch(async (signal) => {
      try {
        await this.listings.remove(listing.id);
        if (signal.aborted) return;
        this.notify("listing_deleted");
        this.onDeleted();
      } catch {
        if (signal.aborted) return;
        this.isDeleting.value = false;
        this.confirmingDelete.value = false;
        this.notify("action_failed");
      }
    });
  }
}
