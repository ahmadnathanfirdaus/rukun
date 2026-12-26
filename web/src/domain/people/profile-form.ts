import type { Interest, Profile, ProfileUpdate } from "rukun-contract";
import { MAX_INTERESTS } from "./interests.ts";
import type { FieldErrors } from "./people.ts";

/** Mostly text, because that is what input fields hold. */
export interface ProfileForm {
  name: string;
  bio: string;
  work: string;
  education: string;
  city: string;
  hometown: string;
  avatarUrl: string;
  coverUrl: string;
  interests: Interest[];
}

/** Same limits as the backend. */
export const PROFILE_LIMITS = { name: 100, bio: 500, work: 100, education: 100, city: 100, hometown: 100 } as const;
const OPTIONAL = ["work", "education", "city", "hometown"] as const;

export const toProfileForm = (p: Profile): ProfileForm => ({
  name: p.name, bio: p.bio, work: p.work ?? "", education: p.education ?? "", city: p.city ?? "", hometown: p.hometown ?? "",
  avatarUrl: p.avatarUrl, coverUrl: p.coverUrl, interests: [...p.interests],
});

export const validateProfile = (form: ProfileForm): FieldErrors => {
  const errors: FieldErrors = {};
  if (!form.name.trim()) errors.name = "required";
  for (const [field, max] of Object.entries(PROFILE_LIMITS)) {
    if (form[field as keyof typeof PROFILE_LIMITS].trim().length > max) errors[field] = "too_long";
  }
  if (form.interests.length > MAX_INTERESTS) errors.interests = "too_long";
  return errors;
};

/** Only what really changed. An emptied optional field becomes null. */
export const profileChanges = (form: ProfileForm, profile: Profile): ProfileUpdate => {
  const change: ProfileUpdate = {};
  for (const field of ["name", "bio", "avatarUrl", "coverUrl"] as const) {
    const value = form[field].trim();
    if (value !== profile[field]) change[field] = value;
  }
  for (const field of OPTIONAL) {
    const value = form[field].trim() || null;
    if (value !== profile[field]) change[field] = value;
  }
  // The order does not count: profiles always show them in the same one.
  if (form.interests.length !== profile.interests.length || form.interests.some((interest) => !profile.interests.includes(interest))) change.interests = form.interests;
  return change;
};
