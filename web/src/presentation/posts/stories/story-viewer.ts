import {
  Alignment, Announcement, Box, Column, DisposableEffect, Element, Image, Modifier, Row, key, remember, rememberLocale, rememberViewModel,
} from "compose-typescript";
import { FullScreenDialog, Text } from "compose-typescript/ui";
import type { Story, StoryTray } from "rukun-contract";
import { videoOf } from "../../../domain/posts/story.ts";
import { stringResource as commonString } from "../../../resources/common/strings.ts";
import { stringResource } from "../../../resources/posts/strings.ts";
import { stringResource as viewerString } from "../../../resources/posts/viewer/strings.ts";
import { Avatar, PersonLink } from "../../shared/avatar.ts";
import { RoundButton } from "../../shared/buttons.ts";
import { Icons } from "../../shared/icons.ts";
import { rememberTimeAgo } from "../../shared/time.ts";
import { rememberMe } from "../../shell/locals.ts";
import { Type } from "../../theme/theme.ts";
import { painted } from "../shared/backgrounds.ts";
import type { LazyDialogProps } from "../shared/lazy-dialog.ts";
import type { StoriesViewModel } from "./stories-view-model.ts";
import { StoryVideo } from "./story-video.ts";
import { StoryViewerViewModel } from "./story-viewer-view-model.ts";

const FRAME_MS = 50;
/** A press longer than this pauses instead of moving on. */
const TAP_MS = 250;
const PAUSE = "M8 5v14M16 5v14", PLAY = "M7 5l12 7-12 7z";
const SOUND = ["M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z", "M16 9a4.5 4.5 0 0 1 0 6", "M18.5 6.5a8 8 0 0 1 0 11"];
const NO_SOUND = ["M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z", "M16 9.5l5 5M21 9.5l-5 5"];

export interface StoryViewerProps extends LazyDialogProps {
  viewing: { trays: StoryTray[]; authorId: number } | null;
  stories: StoriesViewModel;
}

export const StoryViewer = ({ open, viewing, stories, onClose }: StoryViewerProps) => {
  /** The keys belong to the dialog, while the ViewModel only lives as long as its content. */
  const active = remember(() => ({ vm: null as StoryViewerViewModel | null }));
  FullScreenDialog({
    open,
    label: stringResource("story_label"),
    onDismissRequest: onClose,
    onKeyEvent: (e) => active.vm !== null && handleKey(e, active.vm),
    modifier: Modifier.height("100%").background("#0b0c0e").color("#f2f3f5").css({ overflow: "hidden" }),
  }, () => {
    if (!viewing) return;
    const vm = rememberViewModel(() => new StoryViewerViewModel(viewing.trays, viewing.authorId, (id) => stories.markSeen(id), onClose));
    active.vm = vm;
    Player(vm, stories, onClose);
  });
};

/** true when the key did something. */
const handleKey = (e: KeyboardEvent, vm: StoryViewerViewModel): boolean => {
  if (e.key === "ArrowRight") vm.next();
  else if (e.key === "ArrowLeft") vm.previous();
  else if (e.key === "m" && vm.video) vm.setMuted(!vm.isMuted.value);
  // A focused button keeps the space bar for itself. The large areas left and right do not need it: they have the arrows.
  else if (e.key === " " && !(e.target as Element).closest("button:not([data-story-zone]),a")) vm.togglePause();
  else return false;
  return true;
};

const Player = (vm: StoryViewerViewModel, stories: StoriesViewModel, onClose: () => void) => {
  DisposableEffect(vm, () => {
    vm.start();
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      if (!document.hidden) vm.tick(now - last);
      last = now;
    }, FRAME_MS);
    return () => clearInterval(timer);
  });
  const { tray, story } = vm;
  const opened = remember(() => ({ first: story.id, hasMoved: false }));
  opened.hasMoved ||= story.id !== opened.first;
  // Stories change by themselves and by the arrow keys, and neither moves the focus.
  Announcement(opened.hasMoved ? [tray.author.name, viewerString("photo_position", vm.index + 1, tray.stories.length), describe(story, tray.author.name)].join(", ") : "");
  Box({ modifier: Modifier.fillMaxSize(), contentAlignment: Alignment.Center }, () => {
    Box({ modifier: Modifier.position("relative").clip().css({ width: "min(100vw, calc(100dvh * 9 / 16))", height: "100dvh" }) }, () => {
      key(story.id, () => StoryPage(vm, story, tray.author.name));
      TapZones(vm);
      Column({
        modifier: Modifier.position("absolute", { top: 0, left: 0, right: 0 }).zIndex(2).padding(12).css({ gap: "10px", "pointer-events": "none" })
          .background("linear-gradient(rgb(0 0 0 / 0.6), transparent)"),
      }, () => {
        Bars(vm);
        PlayerHeader(vm, stories, onClose);
      });
    });
  });
};

const PlayerHeader = (vm: StoryViewerViewModel, stories: StoriesViewModel, onClose: () => void) => {
  const me = rememberMe();
  const locale = rememberLocale();
  const { tray, story } = vm;
  const paused = vm.isPaused.value;
  Row({ modifier: Modifier.fillMaxWidth().css({ gap: "8px", "pointer-events": "auto" }), verticalAlignment: Alignment.CenterVertically }, () => {
    Avatar(tray.author, { size: 36 });
    Column({ modifier: Modifier.weight(1) }, () => {
      PersonLink(tray.author);
      Text(rememberTimeAgo(story.createdAt, locale), { style: Type.small });
    });
    RoundButton({ label: viewerString(paused ? "story_play" : "story_pause"), icon: paused ? PLAY : PAUSE, size: 36, onClick: () => vm.togglePause() });
    if (vm.video) {
      const muted = vm.isMuted.value;
      RoundButton({ label: viewerString(muted ? "video_sound_on" : "video_sound_off"), icon: muted ? NO_SOUND : SOUND, size: 36, onClick: () => vm.setMuted(!muted) });
    }
    if (tray.author.id === me.id) {
      RoundButton({ label: viewerString("story_delete"), icon: Icons.trash, size: 36, onClick: () => { onClose(); void stories.remove(story.id); } });
    }
    RoundButton({ label: commonString("close"), icon: Icons.close, size: 36, onClick: onClose });
  });
};

/** One bar per story of this person: full, playing, or still to come. */
const Bars = (vm: StoryViewerViewModel) => {
  const { tray, index } = vm;
  Row({ modifier: Modifier.fillMaxWidth().css({ gap: "4px" }).attr("role", "img").semantics(viewerString("photo_position", index + 1, tray.stories.length)) }, () => {
    tray.stories.forEach((s, i) => key(s.id, () => {
      Element("div", { modifier: Modifier.weight(1).height(3).borderRadius(2).background("rgb(255 255 255 / 0.4)").clip() }, () => {
        if (i < index) Fill(1);
        else if (i === index) PlayingFill(vm);
      });
    }));
  });
};
/** Reads the clock on its own, so nothing else recomposes while a story plays. */
const PlayingFill = (vm: StoryViewerViewModel) => {
  Fill(vm.progress);
};
const Fill = (progress: number) => {
  Element("div", { modifier: Modifier.fillMaxHeight().background("#ffffff").style({ width: `${(progress * 100).toFixed(1)}%` }) });
};

const TapZones = (vm: StoryViewerViewModel) => {
  const press = remember(() => ({ at: 0, wasLong: false }));
  const zone = (label: string, place: ReturnType<typeof Modifier.css>, action: () => void) => {
    Element("button", {
      modifier: Modifier.position("absolute", { top: 0, bottom: 0 }).zIndex(1).padding(0).then(place)
        .css({ border: "0", background: "none", cursor: "pointer", "touch-action": "manipulation", "user-select": "none", "-webkit-touch-callout": "none" })
        .focus((m) => m.css({ "outline-offset": "-6px" })),
      attrs: { type: "button", "aria-label": label, "data-story-zone": "" },
      on: {
        pointerdown: () => {
          press.at = performance.now();
          vm.hold();
        },
        pointerup: () => {
          press.wasLong = performance.now() - press.at > TAP_MS;
          vm.release();
        },
        pointercancel: () => vm.release(),
        pointerleave: () => vm.release(),
        contextmenu: (e) => e.preventDefault(),
        click: () => {
          const { wasLong } = press;
          press.wasLong = false;
          if (!wasLong) action();
        },
      },
    });
  };
  key("previous", () => zone(viewerString("story_previous"), Modifier.css({ left: "0", width: "35%" }), () => vm.previous()));
  key("next", () => zone(viewerString("story_next"), Modifier.css({ right: "0", width: "65%" }), () => vm.next()));
};

/** What there is to see, in words. */
const describe = (story: Story, authorName: string): string =>
  story.text || viewerString(videoOf(story) ? "story_video" : "story_photo", authorName);

const StoryPage = (vm: StoryViewerViewModel, story: Story, authorName: string) => {
  const whole = Modifier.position("absolute", { top: 0, left: 0 }).fillMaxSize();
  if (!story.mediaUrl && !videoOf(story)) {
    Box({ modifier: whole.padding(28).css({ "place-content": "center" }).then(painted(story.background ?? "ocean")) }, () => {
      Text(story.text ?? "", { as: "p", textAlign: "center", style: { fontSize: "1.75rem", fontWeight: 700, lineHeight: 1.3 } });
    });
    return;
  }
  const { video } = vm;
  if (video) StoryVideo(vm, video, describe(story, authorName));
  else if (vm.hasBrokenVideo) {
    Box({ modifier: whole.padding(28).css({ "place-content": "center" }) }, () =>
      Text(viewerString("video_broken"), { as: "p", textAlign: "center", style: Type.title, modifier: Modifier.attr("role", "alert") }));
  } else if (story.mediaUrl) {
    Image({ src: story.mediaUrl, contentDescription: describe(story, authorName), priority: true, contentScale: "contain", modifier: whole });
  }
  if (!story.text) return;
  Text(story.text, {
    as: "p", textAlign: "center", style: Type.title,
    modifier: Modifier.position("absolute", { bottom: 32, left: 16, right: 16 }).padding(12).borderRadius(10).background("rgb(0 0 0 / 0.6)"),
  });
};
