import { Alignment, Column, Icon, Modifier, Row } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import type { Post } from "rukun-contract";
import { stringResource } from "../../../resources/posts/strings.ts";
import { Icons } from "../../shared/icons.ts";
import { Type } from "../../theme/theme.ts";
import type { PostOverlays } from "../store/post-overlays.ts";
import { MediaGrid } from "./media-grid.ts";
import { PostBody } from "./post-body.ts";
import { PostHeader } from "./post-header.ts";

const frame = Modifier.border(1, Colors.outline).borderRadius(8).clip().css({ "align-self": "stretch" }).margin({ horizontal: 16 });

/** The original inside a share. It follows changes made to the original anywhere else. */
export const SharedPost = (shared: Post | "unavailable", overlays: PostOverlays) => {
  const entry = shared === "unavailable" ? undefined : overlays.services.store.find(shared.id);
  if (!entry || entry.isDeleted.value) return Unavailable();
  const post = entry.content.value;
  Column({ modifier: frame.css({ gap: "12px" }).padding({ bottom: 12 }) }, () => {
    MediaGrid(entry, overlays);
    Row({ modifier: Modifier.fillMaxWidth().padding({ horizontal: 12, top: post.media.length ? 0 : 12 }) }, () => PostHeader(post, 32));
    PostBody(post, 12);
  });
};

const Unavailable = () => {
  Row({ modifier: frame.padding(14).color(Colors.muted).css({ gap: "10px" }), verticalAlignment: Alignment.CenterVertically }, () => {
    Icon(Icons.lock, { size: 22 });
    Text(stringResource("post_unavailable"), { style: Type.body });
  });
};
