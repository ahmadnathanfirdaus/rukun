import type { PostUpdate } from "rukun-contract";
import { ValidationFailed } from "../../shared/http/errors.ts";
import { createReader } from "../../shared/validation.ts";
import { AUDIENCES, BACKGROUNDS, FEELINGS, MAX_BACKGROUND_TEXT, MAX_MEDIA, MAX_TEXT, type PostDraft } from "./model.ts";

export const readNewPost = (input: Record<string, unknown>): PostDraft => {
  const reader = createReader(input);
  const draft: PostDraft = {
    text: reader.text("text", { max: MAX_TEXT, optional: true }),
    audience: reader.oneOf("audience", AUDIENCES),
    background: reader.optionalOneOf("background", BACKGROUNDS),
    feeling: reader.optionalOneOf("feeling", FEELINGS),
    location: reader.text("location", { max: 100, optional: true }) || null,
    mediaIds: reader.ids("mediaIds", MAX_MEDIA),
    groupSlug: reader.text("groupSlug", { max: 200, optional: true }) || null,
    sharedPostId: reader.id("sharedPostId"),
  };
  // Without this, a malformed group would quietly turn into a post on the author's own profile.
  if (input.groupSlug != null && !draft.groupSlug) reader.fail("groupSlug", "invalid");
  if (!draft.text && !draft.mediaIds.length && !draft.sharedPostId) reader.fail("text", "required");
  if (draft.background && draft.mediaIds.length) reader.fail("background", "invalid");
  if (draft.background && !draft.text) reader.fail("text", "required");
  if (draft.background && draft.text.length > MAX_BACKGROUND_TEXT) reader.fail("text", "too_long");
  reader.done();
  return draft;
};

/** `post` is the post as it is now; its rules still apply after the change. */
export const readPostUpdate = (input: Record<string, unknown>, post: { canBeEmpty: boolean; hasBackground: boolean }): PostUpdate => {
  const reader = createReader(input);
  const update: PostUpdate = {};
  if (reader.has("text")) {
    if (typeof input.text !== "string") throw new ValidationFailed({ text: "invalid" });
    update.text = reader.text("text", { max: post.hasBackground ? MAX_BACKGROUND_TEXT : MAX_TEXT, optional: post.canBeEmpty && !post.hasBackground });
  }
  if (reader.has("audience")) update.audience = reader.oneOf("audience", AUDIENCES);
  reader.done();
  return update;
};
