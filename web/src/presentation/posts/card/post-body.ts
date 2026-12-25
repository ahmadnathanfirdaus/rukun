import { Alignment, Box, Modifier } from "compose-typescript";
import { painted } from "../shared/backgrounds.ts";
import type { PostContent } from "../store/post-entry.ts";
import { PostText } from "./post-text.ts";

/** The words of a post: normal text, or large text on a colored background. */
export const PostBody = (post: PostContent, padding: number, full = false) => {
  if (!post.text) return;
  if (!post.background || post.media.length) {
    PostText(post.text, { full, modifier: Modifier.padding({ horizontal: padding }) });
    return;
  }
  Box({
    modifier: Modifier.fillMaxWidth().heightIn({ min: 280 }).padding({ horizontal: 24, vertical: 32 }).then(painted(post.background))
      .css({ "--post-link": "currentColor" }),
    contentAlignment: Alignment.Center,
  }, () => {
    PostText(post.text, {
      full: true, style: { fontSize: "clamp(1.375rem, 5vw, 1.75rem)", fontWeight: 700, lineHeight: 1.3 }, modifier: Modifier.css({ "text-align": "center" }),
    });
  });
};
