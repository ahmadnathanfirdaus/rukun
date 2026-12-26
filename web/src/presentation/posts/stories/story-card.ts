import { Box, Element, Icon, Image, Modifier } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import type { Story, StoryTray, UserSummary } from "rukun-contract";
import { videoOf } from "../../../domain/posts/story.ts";
import { stringResource } from "../../../resources/posts/strings.ts";
import { Avatar } from "../../shared/avatar.ts";
import { Icons } from "../../shared/icons.ts";
import { Type } from "../../theme/theme.ts";
import { VideoBadge, VideoStill } from "../media/video-tile.ts";
import { StoryComposer, StoryViewer } from "../parts.ts";
import { painted } from "../shared/backgrounds.ts";
import { bareButton } from "../shared/look.ts";
import { preloadOnIntent } from "../../shared/on-demand.ts";

export const TILE_WIDTH = 112;
export const TILE_HEIGHT = 200;
const tile = bareButton.width(TILE_WIDTH).height(TILE_HEIGHT).borderRadius(10).css({ "flex-shrink": "0", "scroll-snap-align": "start" });
const newIntent = preloadOnIntent(StoryComposer), viewIntent = preloadOnIntent(StoryViewer);
const fill = Modifier.position("absolute", { top: 0, left: 0 }).fillMaxSize();

export const CreateStoryCard = (me: UserSummary, onClick: () => void) => {
  Element("button", {
    modifier: tile.background(Colors.surface).border(1, Colors.outline).then(newIntent), attrs: { type: "button", "aria-haspopup": "dialog" }, on: { click: () => onClick() },
  }, () => {
    Image({ src: me.avatarUrl, contentDescription: "", width: TILE_WIDTH, height: 140, contentScale: "cover", modifier: Modifier.fillMaxWidth().height(140) });
    Box({
      modifier: Modifier.position("absolute", { top: 122, left: `calc(50% - 18px)` }).size(36).borderRadius("50%").background(Colors.primary)
        .color(Colors.onPrimary).border(3, Colors.surface).css({ "place-content": "center" }),
    }, () => Icon(Icons.plus, { size: 18, strokeWidth: 2.5 }));
    Text(stringResource("story_create"), {
      style: { ...Type.small, fontWeight: 600 }, // Large text grows over the picture and has to stay readable there.
      modifier: Modifier.position("absolute", { bottom: 0, left: 0, right: 0 }).css({ "text-align": "center" }).padding({ horizontal: 4, bottom: 10 }).background(Colors.surface),
    });
  });
};

/** Latest story of one person. A colored ring marks stories that were not seen yet. */
export const StoryCard = (tray: StoryTray, onOpen: () => void) => {
  const { author, stories, allSeen } = tray;
  Element("button", {
    modifier: tile.then(viewIntent),
    attrs: { type: "button", "aria-haspopup": "dialog", "aria-label": stringResource(allSeen ? "story_open" : "story_open_new", author.name) },
    on: { click: () => onOpen() },
  }, () => {
    const latest = stories[stories.length - 1];
    const video = videoOf(latest);
    StoryPicture(latest);
    Box({ modifier: fill.background("linear-gradient(rgb(0 0 0 / 0.25), transparent 35%, transparent 55%, rgb(0 0 0 / 0.7))") });
    if (video) VideoBadge(video.durationMs, Modifier.css({ left: "auto", bottom: "auto", top: "10px", right: "8px" }));
    Box({
      modifier: Modifier.position("absolute", { top: 8, left: 8 }).borderRadius("50%").padding(2).background(Colors.surface)
        .border(3, allSeen ? Colors.outline : Colors.primary),
    }, () => Avatar(author, { size: 30 }));
    Text(author.name, {
      maxLines: 2, color: "#ffffff", style: { ...Type.small, fontWeight: 600 },
      modifier: Modifier.position("absolute", { bottom: 8, left: 8, right: 8 }).css({ "text-align": "start" }),
    });
  });
};

const StoryPicture = (story: Story) => {
  const video = videoOf(story);
  const picture = story.mediaUrl ?? video?.posterUrl;
  if (picture) {
    Image({ src: picture, contentDescription: "", width: TILE_WIDTH, height: TILE_HEIGHT, contentScale: "cover", modifier: fill });
    return;
  }
  if (video) return VideoStill(video);
  Box({ modifier: fill.padding(8).css({ "place-content": "center" }).then(painted(story.background ?? "ocean")) }, () => {
    Text(story.text ?? "", { maxLines: 4, style: Type.small, textAlign: "center" });
  });
};
