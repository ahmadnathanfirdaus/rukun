import { ViewModel, derivedStateOf, mutableStateOf, type FormState, type State } from "compose-typescript";
import type { ImagePresetName } from "compose-typescript/image";
import type { Listing } from "rukun-contract";
import { toNewListing, validateListingDraft, type ListingDraft, type ListingRepository } from "../../../domain/communities/marketplace/listing.ts";
import { createDomainForm } from "../domain-form.ts";
import { ListingPhotos, type ListingPhoto, type PhotoUploads, type PreparePhoto } from "./listing-photos.ts";

/** The photos are not a value of the form, but it has something to say about them. */
export type SellForm = ListingDraft & { mediaIds: null };
const EMPTY: SellForm = { title: "", price: "", city: "", category: "", condition: "", description: "", mediaIds: null };

export interface NewListingOptions {
  listings: ListingRepository;
  /** Belongs to this ViewModel, which ends it. */
  uploads: PhotoUploads;
  prepare: PreparePhoto;
  quality: ImagePresetName;
  onSaved: (listing: Listing) => void;
}

export class NewListingViewModel extends ViewModel {
  readonly form: FormState<SellForm>;
  readonly photos: ListingPhotos;
  private readonly isSaved = mutableStateOf(false);
  /** Leaving now would lose something. */
  readonly isStarted: State<boolean>;

  constructor({ listings, uploads, prepare, quality, onSaved }: NewListingOptions) {
    super();
    this.photos = new ListingPhotos({
      scope: this.viewModelScope, uploads, prepare, quality,
      // The title may still be empty, but a file name is better than no description at all.
      describe: (photo) => this.form.values.title.trim() || photo.name.replace(/\.\w+$/, ""),
    });
    this.form = createDomainForm<SellForm, Listing>(this.viewModelScope, {
      initial: EMPTY,
      fields: ["title", "price", "city", "category", "condition", "description", "mediaIds"],
      validate: (draft) => ({
        ...validateListingDraft(draft, this.photos.all.length),
        ...(this.photos.needsAttention && { mediaIds: "invalid" as const }),
      }),
      // The button waits for the photos, but it is not the only way to send a form.
      save: async (draft) => this.photos.isBusy ? { outcome: "invalid", errors: { "": "invalid" } } : listings.create(toNewListing(draft, this.photos.media.map((m) => m.id))),
      onSaved: (listing) => {
        this.isSaved.value = true;
        onSaved(listing);
      },
    });
    this.isStarted = derivedStateOf(() => !this.isSaved.value && (this.form.isChanged || this.photos.all.length > 0));
  }

  addPhotos(files: readonly File[]): void {
    this.photos.add(files);
  }
  retryPhoto(photo: ListingPhoto): void {
    this.photos.retry(photo);
  }
  resumePhoto(photo: ListingPhoto): void {
    photo.upload?.resume();
  }
  removePhoto(photo: ListingPhoto): void {
    this.photos.remove(photo);
  }

  protected override onCleared(): void {
    this.photos.dispose();
  }
}
