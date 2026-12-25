import type { Audience, Feeling, NewPost, PostBackground } from "rukun-contract";

export const TEXT_LIMIT = 5000;
export const LOCATION_LIMIT = 80;
/** Photos and videos together. */
export const MEDIA_LIMIT = 10;
/** Longer text does not fit on a colored background. */
export const BACKGROUND_TEXT_LIMIT = 130;

export const AUDIENCES: Audience[] = ["public", "friends", "only_me"];
export const BACKGROUNDS: PostBackground[] = ["sunset", "ocean", "forest", "berry", "night", "citrus"];
export const FEELINGS: Feeling[] = ["happy", "loved", "grateful", "tired", "excited", "sad", "hungry", "proud"];

export interface PostDraft {
  text: string;
  audience: Audience;
  background: PostBackground | null;
  feeling: Feeling | null;
  location: string;
}
export const EMPTY_DRAFT: PostDraft = { text: "", audience: "friends", background: null, feeling: null, location: "" };

/** Nothing that would be missed. The audience alone does not count. */
export const isEmptyDraft = ({ text, background, feeling, location }: PostDraft): boolean =>
  !text.trim() && !background && !feeling && !location.trim();

export type DraftProblem = "empty" | "too_long" | "uploading";

export const canUseBackground = (text: string, mediaCount: number): boolean =>
  mediaCount === 0 && text.trim().length <= BACKGROUND_TEXT_LIMIT && text.split("\n").length <= 5;

export const findProblem = (draft: PostDraft, media: readonly { mediaId: number | null }[]): DraftProblem | null => {
  const text = draft.text.trim();
  if (text.length > TEXT_LIMIT) return "too_long";
  if (media.some((m) => m.mediaId === null)) return "uploading";
  return text || media.length ? null : "empty";
};

export const toNewPost = (draft: PostDraft, mediaIds: number[], groupSlug?: string): NewPost => ({
  text: draft.text.trim(),
  audience: groupSlug ? "public" : draft.audience,
  background: draft.text.trim() && canUseBackground(draft.text, mediaIds.length) ? draft.background : null,
  feeling: draft.feeling,
  location: draft.location.trim() || null,
  mediaIds,
  groupSlug: groupSlug ?? null,
});
