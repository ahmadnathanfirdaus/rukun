import { people } from "../../di/people.ts";
import { createMediaUploads } from "../../di/uploads.ts";
import { EditProfileViewModel } from "./edit-profile-view-model.ts";
import type { MakePicture } from "./pictures/make-picture.ts";
import type { CreateProfileEditor } from "./profile-view-model.ts";

/** Everything for editing the own profile, downloaded together when someone starts to. A seam, like friend-button.ts. */
export { EditProfileDialog } from "./edit-profile-dialog.ts";

/** Cutting pictures is only needed for people who choose one. */
const makePicture: MakePicture = async (...args) => (await import("./pictures/make-picture.ts")).makePicture(...args);

export const createProfileEditor: CreateProfileEditor = (profile, onSaved) =>
  new EditProfileViewModel(profile, { people, createUploads: createMediaUploads, makePicture }, onSaved);
