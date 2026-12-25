import type { Audience, Feeling, PostBackground } from "rukun-contract";

export const AUDIENCES: readonly Audience[] = ["public", "friends", "only_me"];
export const BACKGROUNDS: readonly PostBackground[] = ["sunset", "ocean", "forest", "berry", "night", "citrus"];
export const FEELINGS: readonly Feeling[] = ["happy", "loved", "grateful", "tired", "excited", "sad", "hungry", "proud"];

export const MAX_TEXT = 5000;
/** Longer text does not fit on a colored background. */
export const MAX_BACKGROUND_TEXT = 130;
export const MAX_MEDIA = 10;

/** A checked NewPost, before looking anything up. */
export interface PostDraft {
  text: string;
  audience: Audience;
  background: PostBackground | null;
  feeling: Feeling | null;
  location: string | null;
  mediaIds: number[];
  groupSlug: string | null;
  sharedPostId: number | null;
}
