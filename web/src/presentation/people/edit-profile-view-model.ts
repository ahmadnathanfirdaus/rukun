import { ViewModel, derivedStateOf, mutableStateOf, type Job } from "compose-typescript";
import type { UploadHandle } from "compose-typescript/files";
import type { CropOptions } from "compose-typescript/image";
import type { MediaItem, Profile } from "rukun-contract";
import type { MediaUploads } from "../../di/uploads.ts";
import type { FieldErrors, PeopleRepository } from "../../domain/people/people.ts";
import { PICTURE_FIELD, type PictureKind } from "../../domain/people/pictures.ts";
import { profileChanges, toProfileForm, validateProfile, type ProfileForm } from "../../domain/people/profile-form.ts";
import type { MakePicture } from "./pictures/make-picture.ts";

export type EditNotice = "picture_rejected" | "picture_waiting" | "save_failed" | null;

/** A picture that was chosen but not saved yet. */
export interface NewPicture {
  /** null while it is being cut out. */
  file: File | null;
  upload: UploadHandle<MediaItem> | null;
}

export interface EditProfileDependencies {
  people: Pick<PeopleRepository, "updateProfile">;
  createUploads: (kind: PictureKind) => MediaUploads;
  makePicture: MakePicture;
}

/** Form of the edit dialog. Pictures are sent when chosen and applied on save. */
export class EditProfileViewModel extends ViewModel {
  readonly form;
  readonly errors = mutableStateOf<FieldErrors>({});
  readonly notice = mutableStateOf<EditNotice>(null);
  readonly saving = mutableStateOf(false);
  readonly pictures = mutableStateOf<Partial<Record<PictureKind, NewPicture>>>({});
  private readonly changed = derivedStateOf(() =>
    Object.keys(this.pictures.value).length > 0 || Object.keys(profileChanges(this.form.value, this.profile)).length > 0);
  private readonly jobs = new Map<PictureKind, Job>();
  private readonly uploads = new Map<PictureKind, MediaUploads>();

  constructor(
    private readonly profile: Profile,
    private readonly deps: EditProfileDependencies,
    private readonly onSaved: (profile: Profile) => void,
  ) {
    super();
    this.form = mutableStateOf<ProfileForm>(toProfileForm(profile));
  }

  /** Something would be lost when the form closes now. What was sent already is applied either way. */
  get hasChanges(): boolean {
    return this.changed.value && !this.saving.value;
  }

  edit(change: Partial<ProfileForm>): void {
    this.form.value = { ...this.form.value, ...change };
    this.forgetErrors(Object.keys(change));
  }

  choosePicture(kind: PictureKind, photo: File, crop: CropOptions | null): void {
    this.removePicture(kind);
    this.setPicture(kind, { file: null, upload: null });
    this.jobs.set(kind, this.viewModelScope.launch(async (signal) => {
      try {
        const file = await this.deps.makePicture(kind, photo, crop, signal);
        if (!signal.aborted) this.setPicture(kind, { file, upload: this.uploadsOf(kind).add(file, { alt: this.profile.name }) });
      } catch {
        if (signal.aborted) return;
        this.setPicture(kind, null);
        this.notice.value = "picture_rejected";
      }
    }));
  }
  /** Goes back to the picture the profile has now. */
  removePicture(kind: PictureKind): void {
    this.jobs.get(kind)?.cancel();
    const upload = this.pictures.value[kind]?.upload;
    if (upload) this.uploadsOf(kind).manager.remove(upload);
    this.setPicture(kind, null);
    this.notice.value = null;
    this.forgetErrors([PICTURE_FIELD[kind]]);
  }

  save(): void {
    if (this.saving.value) return;
    this.errors.value = validateProfile(this.form.value);
    this.notice.value = null;
    if (Object.keys(this.errors.value).length) return;
    const form = { ...this.form.value };
    for (const [kind, { upload }] of Object.entries(this.pictures.value) as [PictureKind, NewPicture][]) {
      if (!upload?.result) {
        this.notice.value = "picture_waiting";
        return;
      }
      form[PICTURE_FIELD[kind]] = upload.result.url;
    }
    const change = profileChanges(form, this.profile);
    if (!Object.keys(change).length) return this.onSaved(this.profile);

    this.saving.value = true;
    // Not tied to the signal: once sent, the header and profile should follow even when the dialog is closed.
    this.viewModelScope.launch(async () => {
      try {
        const result = await this.deps.people.updateProfile(change);
        if (result.outcome === "ok") this.onSaved(result.profile);
        else this.errors.value = result.errors;
      } catch {
        this.notice.value = "save_failed";
      } finally {
        this.saving.value = false;
      }
    });
  }

  protected override onCleared(): void {
    for (const { manager } of this.uploads.values()) manager.dispose();
  }

  private uploadsOf(kind: PictureKind): MediaUploads {
    const uploads = this.uploads.get(kind) ?? this.deps.createUploads(kind);
    this.uploads.set(kind, uploads);
    return uploads;
  }
  private setPicture(kind: PictureKind, picture: NewPicture | null): void {
    const { [kind]: _old, ...others } = this.pictures.value;
    this.pictures.value = picture ? { ...others, [kind]: picture } : others;
  }
  private forgetErrors(fields: string[]): void {
    this.errors.value = Object.fromEntries(Object.entries(this.errors.value).filter(([field]) => !fields.includes(field)));
  }
}
