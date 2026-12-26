import { ViewModel, mutableStateOf, type FormState, type State } from "compose-typescript";
import type { Listing, Offer, OfferStatus, Review } from "rukun-contract";
import { parsePrice } from "../../../../domain/communities/marketplace/listing.ts";
import { OfferChangedError, isOpen, validateOffer, validateReview, type OfferDraft, type OfferRepository } from "../../../../domain/communities/marketplace/offer.ts";
import { createDomainForm } from "../../domain-form.ts";
import { Loaded } from "../../loaded.ts";
import type { Notify } from "../../notices.ts";

export interface OffersOptions {
  offers: OfferRepository;
  listing: Listing;
  notify: Notify;
  /** The item was sold with one of the offers. */
  onSold: () => void;
}

/** What people offer for one listing: everything for the seller, their own for a buyer. */
export class OffersViewModel extends ViewModel {
  readonly offers: Loaded<Offer[]>;
  readonly isMaking = mutableStateOf(false);
  readonly form: FormState<OfferDraft>;
  /** The offer whose answer is on its way. */
  private readonly answering = mutableStateOf<number | null>(null);

  constructor(private readonly options: OffersOptions) {
    super();
    const { offers, listing, notify } = options;
    this.offers = new Loaded(this.viewModelScope, (signal) => offers.ofListing(listing.id, signal));
    this.form = createDomainForm<OfferDraft, Offer>(this.viewModelScope, {
      initial: { price: "", note: "" }, fields: ["price", "note"], validate: validateOffer,
      save: ({ price, note }) => this.unlessChanged(offers.make(listing.id, { price: parsePrice(price)!, note: note.trim() })),
      onSaved: (offer) => {
        this.show(offer);
        this.isMaking.value = false;
        notify("offer_sent");
      },
    });
  }

  get busyOffer(): State<number | null> { return this.answering; }

  startMaking(): void {
    this.form.reset();
    this.isMaking.value = true;
  }
  canMake(offers: readonly Offer[]): boolean {
    return !this.options.listing.isSold && !offers.some(isOpen);
  }

  answer(offer: Offer, status: Exclude<OfferStatus, "waiting">): void {
    if (this.answering.value !== null) return;
    this.answering.value = offer.id;
    this.viewModelScope.launch(async (signal) => {
      try {
        const answered = await this.unlessChanged(this.options.offers.answer(offer.id, status));
        if (signal.aborted) return;
        this.show(answered);
        if (status !== "done") return;
        // All other offers were declined with it.
        this.offers.refresh();
        this.options.onSold();
      } catch (error) {
        if (!signal.aborted && !(error instanceof OfferChangedError)) this.options.notify("action_failed");
      } finally {
        if (!signal.aborted) this.answering.value = null;
      }
    });
  }

  /** Belongs to the offer, so it is made together with its fields. */
  reviewForm(offer: Offer): FormState<Review> {
    return createDomainForm<Review, Offer>(this.viewModelScope, {
      initial: { stars: 0, text: "" }, fields: ["stars", "text"], validate: validateReview,
      save: ({ stars, text }) => this.options.offers.review(offer.id, { stars, text: text.trim() }),
      onSaved: (reviewed) => {
        this.show(reviewed);
        this.options.notify("review_sent");
      },
    });
  }

  private show(offer: Offer): void {
    this.offers.update((offers) => (offers.some((o) => o.id === offer.id) ? offers.map((o) => (o.id === offer.id ? offer : o)) : [offer, ...offers]));
  }
  /** Says so, and shows how things are now. */
  private async unlessChanged<T>(request: Promise<T>): Promise<T> {
    try {
      return await request;
    } catch (error) {
      if (error instanceof OfferChangedError) {
        this.options.notify("offer_changed");
        this.offers.refresh();
      }
      throw error;
    }
  }
}
