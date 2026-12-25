import { ViewModel, derivedStateOf, mutableStateOf, type State } from "compose-typescript";
import type { ImagePresetName } from "compose-typescript/image";
import type { Listing } from "rukun-contract";
import { toNewListing, validateListingDraft, type ListingDraft, type ListingRepository } from "../../../domain/communities/marketplace/listing.ts";
import { FormState } from "../form-state.ts";
import type { Notify } from "../notices.ts";
import { ListingPhotos, type ListingPhoto, type PhotoUploads, type PreparePhoto } from "./listing-photos.ts";

const EMPTY: ListingDraft = { title: "", price: "", city: "", category: "", condition: "", description: "" };

export interface NewListingOptions {
  listings: ListingRepository;
  /** Belongs to this ViewModel, which ends it. */
  uploads: PhotoUploads;
  prepare: PreparePhoto;
  quality: ImagePresetName;
  notify: Notify;
  onSaved: (listing: Listing) => void;
}

export class NewListingViewModel extends ViewModel {
  readonly form: FormState<ListingDraft, Listing>;
  readonly photos: ListingPhotos;
  private readonly isSaved = mutableStateOf(false);
  /** Leaving now would lose something. */
  readonly isStarted: State<boolean>;

  constructor({ listings, uploads, prepare, quality, notify, onSaved }: NewListingOptions) {
    super();
    this.photos = new ListingPhotos({
      scope: this.viewModelScope, uploads, prepare, quality,
      // The title may still be empty, but a file name is better than no description at all.
      describe: (photo) => this.form.values.value.title.trim() || photo.name.replace(/\.\w+$/, ""),
    });
    this.form = new FormState(this.viewModelScope, {
      initial: EMPTY,
      validate: (draft) => ({
        ...validateListingDraft(draft, this.photos.all.length),
        ...(this.photos.needsAttention && { mediaIds: "invalid" as const }),
      }),
      save: (draft) => listings.create(toNewListing(draft, this.photos.media.map((m) => m.id))),
      onSaved: (listing) => {
        this.isSaved.value = true;
        onSaved(listing);
      },
      notify,
    });
    this.isStarted = derivedStateOf(() => !this.isSaved.value && (this.form.isChanged.value || this.photos.all.length > 0));
  }

  addPhotos(files: readonly File[]): void {
    this.photos.add(files);
    this.form.clearError("mediaIds");
  }
  retryPhoto(photo: ListingPhoto): void {
    this.photos.retry(photo);
    this.form.clearError("mediaIds");
  }
  resumePhoto(photo: ListingPhoto): void {
    photo.upload?.resume();
    this.form.clearError("mediaIds");
  }
  removePhoto(photo: ListingPhoto): void {
    this.photos.remove(photo);
    this.form.clearError("mediaIds");
  }

  submit(): void {
    if (!this.photos.isBusy) this.form.submit();
  }

  protected override onCleared(): void {
    this.photos.dispose();
  }
}
