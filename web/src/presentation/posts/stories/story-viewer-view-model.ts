import { ViewModel, mutableStateOf, type State } from "compose-typescript";
import type { MediaItem, Story, StoryTray } from "rukun-contract";
import { STORY_DURATION_MS, firstUnseen, videoOf } from "../../../domain/posts/story.ts";

/**
 * Plays the stories of one person after another. `trays` is the list at the moment of opening,
 * so stories marked as seen meanwhile do not change the order.
 */
export class StoryViewerViewModel extends ViewModel {
  private readonly trayIndex;
  private readonly storyIndex;
  private readonly time = mutableStateOf(0);
  private readonly stopped = mutableStateOf(false);
  private readonly held = mutableStateOf(false);
  private readonly silent = mutableStateOf(false);
  /** Length of the current video, once the file itself told it. */
  private readonly videoLength = mutableStateOf<number | null>(null);
  /** This browser cannot play the current video. Its story then takes as long as a photo. */
  private readonly videoFailed = mutableStateOf(false);

  constructor(
    private readonly trays: StoryTray[],
    authorId: number,
    private readonly onSeen: (storyId: number) => void,
    private readonly onEnd: () => void,
  ) {
    super();
    const start = Math.max(0, trays.findIndex((t) => t.author.id === authorId));
    this.trayIndex = mutableStateOf(start);
    this.storyIndex = mutableStateOf(firstUnseen(trays[start]));
  }

  get tray(): StoryTray { return this.trays[this.trayIndex.value]; }
  get index(): number { return this.storyIndex.value; }
  get story(): Story { return this.tray.stories[this.storyIndex.value]; }
  /** How much of the current story has played, from 0 to 1. */
  get progress(): number { return Math.min(1, this.time.value / this.duration); }
  /** The video of the current story, unless it cannot be played. */
  get video(): MediaItem | null { return this.videoFailed.value ? null : videoOf(this.story); }
  get hasBrokenVideo(): boolean { return this.videoFailed.value; }
  private get duration(): number {
    const { video } = this;
    return video ? this.videoLength.value ?? video.durationMs ?? STORY_DURATION_MS : STORY_DURATION_MS;
  }
  /** Stopped with the pause button. Holding a finger only pauses for a moment. */
  get isPaused(): State<boolean> { return this.stopped; }
  get isRunning(): boolean { return !this.stopped.value && !this.held.value; }
  /** The choice stays for the videos that follow. */
  get isMuted(): State<boolean> { return this.silent; }

  /** Call once the first story is on screen. */
  start(): void {
    this.onSeen(this.story.id);
  }
  /** For photos and text. A video keeps its own time, also while it waits for the network. */
  tick(millis: number): void {
    if (!this.isRunning || this.video) return;
    this.time.value += millis;
    if (this.time.value >= STORY_DURATION_MS) this.next();
  }
  followVideo(positionMs: number, durationMs: number | null): void {
    this.time.value = positionMs;
    if (durationMs) this.videoLength.value = durationMs;
  }
  skipVideo(): void {
    this.videoFailed.value = true;
    this.time.value = 0;
  }
  setMuted(muted: boolean): void {
    this.silent.value = muted;
  }
  hold(): void {
    this.held.value = true;
  }
  release(): void {
    this.held.value = false;
  }
  togglePause(): void {
    this.stopped.value = !this.stopped.value;
  }

  next(): void {
    if (this.storyIndex.value < this.tray.stories.length - 1) this.show(this.trayIndex.value, this.storyIndex.value + 1);
    else if (this.trayIndex.value < this.trays.length - 1) this.show(this.trayIndex.value + 1, firstUnseen(this.trays[this.trayIndex.value + 1]));
    else this.onEnd();
  }
  previous(): void {
    if (this.storyIndex.value > 0) this.show(this.trayIndex.value, this.storyIndex.value - 1);
    else if (this.trayIndex.value > 0) this.show(this.trayIndex.value - 1, this.trays[this.trayIndex.value - 1].stories.length - 1);
    else this.show(0, 0);
  }

  private show(tray: number, story: number): void {
    this.trayIndex.value = tray;
    this.storyIndex.value = story;
    this.time.value = 0;
    this.videoLength.value = null;
    this.videoFailed.value = false;
    this.onSeen(this.story.id);
  }
}
