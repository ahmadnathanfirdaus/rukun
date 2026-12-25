import type { MediaItem, NewStory, Story, StoryTray } from "rukun-contract";

export const STORY_TEXT_LIMIT = 200;
/** Of a photo or text. A video takes as long as it is. */
export const STORY_DURATION_MS = 5000;

export interface StoryRepository {
  trays(signal?: AbortSignal): Promise<StoryTray[]>;
  create(story: NewStory): Promise<Story>;
  markSeen(id: number): Promise<void>;
  remove(id: number): Promise<void>;
}

export const videoOf = ({ media }: Story): MediaItem | null => (media?.kind === "video" ? media : null);

/** Where a viewer starts: the first story not seen yet, or the beginning. */
export const firstUnseen = (tray: StoryTray): number => Math.max(0, tray.stories.findIndex((s) => !s.isSeen));

export const withSeen = (tray: StoryTray, storyId: number): StoryTray => {
  const stories = tray.stories.map((s) => (s.id === storyId ? { ...s, isSeen: true } : s));
  return { ...tray, stories, allSeen: stories.every((s) => s.isSeen) };
};
