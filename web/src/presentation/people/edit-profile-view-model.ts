import { FormState, ViewModel, derivedStateOf, mutableStateOf, type Job, type SubmitResult } from "compose-typescript";
import type { UploadHandle } from "compose-typescript/files";
import type { CropOptions } from "compose-typescript/image";
import type { MediaItem, Profile } from "rukun-contract";
import type { MediaUploads } from "../../di/uploads.ts";
import type { PeopleRepository } from "../../domain/people/people.ts";
import { PICTURE_FIELD, type PictureKind } from "../../domain/people/pictures.ts";
import { profileChanges, toProfileForm, validateProfile, type ProfileForm } from "../../domain/people/profile-form.ts";
import { pageLanguage } from "../../resources/locales.ts";
import { getString } from "../../resources/people/profile-editor/strings.ts";
import { errorsFrom, rulesFrom } from "../shared/domain-rules.ts";
import { sayProblem } from "./form-errors.ts";
import type { MakePicture } from "./pictures/make-picture.ts";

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
  readonly form: FormState<ProfileForm>;
  readonly pictures = mutableStateOf<Partial<Record<PictureKind, NewPicture>>>({});
  /** A file that could not be used at all. */
  readonly hasRejected = mutableStateOf(false);
  private readonly changed = derivedStateOf(() =>
    Object.keys(this.pictures.value).length > 0 || Object.keys(profileChanges(this.form.values, this.profile)).length > 0);
  private readonly jobs = new Map<PictureKind, Job>();
  private readonly uploads = new Map<PictureKind, MediaUploads>();

  constructor(
    private readonly profile: Profile,
    private readonly deps: EditProfileDependencies,
    private readonly onSaved: (profile: Profile) => void,
  ) {
    super();
    this.form = new FormState<ProfileForm>({
      scope: this.viewModelScope, initial: toProfileForm(profile),
      rules: rulesFrom(["name", "bio", "work", "education", "city", "hometown", "interests"], validateProfile, sayProblem),
      onSubmit: (values) => this.save(values),
    });
  }

  /** Something would be lost when the form closes now. What was sent already is applied either way. */
  get hasChanges(): boolean {
    return this.changed.value && !this.form.isSubmitting;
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
        this.hasRejected.value = true;
      }
    }));
  }
  /** Goes back to the picture the profile has now. */
  removePicture(kind: PictureKind): void {
    this.jobs.get(kind)?.cancel();
    const upload = this.pictures.value[kind]?.upload;
    if (upload) this.uploadsOf(kind).manager.remove(upload);
    this.setPicture(kind, null);
    this.hasRejected.value = false;
    // What the server said was about the picture that is gone now.
    this.form.set(PICTURE_FIELD[kind], this.profile[PICTURE_FIELD[kind]]);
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
  private async save(values: ProfileForm): Promise<SubmitResult | undefined> {
    const form = { ...values };
    for (const [kind, { upload }] of Object.entries(this.pictures.value) as [PictureKind, NewPicture][]) {
      if (!upload?.result) return { errors: { "": () => getString(pageLanguage(), "picture_waiting") } };
      form[PICTURE_FIELD[kind]] = upload.result.url;
    }
    const change = profileChanges(form, this.profile);
    if (!Object.keys(change).length) {
      this.onSaved(this.profile);
      return undefined;
    }
    try {
      // Not tied to the signal: once sent, the header and profile should follow even when the dialog is closed.
      const result = await this.deps.people.updateProfile(change);
      if (result.outcome !== "ok") return { errors: errorsFrom(result.errors, sayProblem) };
      this.onSaved(result.profile);
      return undefined;
    } catch {
      return { errors: { "": () => getString(pageLanguage(), "save_failed") } };
    }
  }
}
