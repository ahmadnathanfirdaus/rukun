import type { MediaItem, Story, StoryTray, UserSummary } from "rukun-contract";
import type { AppEvents } from "../../shared/app-events.ts";
import { Forbidden, NotFound, ValidationFailed } from "../../shared/http/errors.ts";
import { createReader } from "../../shared/validation.ts";
import { BACKGROUNDS } from "../posts/model.ts";
import type { StoryRepository, StoryRow } from "./repository.ts";

const LIFETIME_MS = 24 * 60 * 60 * 1000;
const MAX_TEXT = 500;

const toStory = ({ id, mediaUrl, mediaId, text, background, createdAt, isSeen }: StoryRow, media: Map<number, MediaItem>): Story => ({
  id, mediaUrl, media: (mediaId !== null && media.get(mediaId)) || null, text, background, createdAt: new Date(createdAt).toISOString(), isSeen: isSeen === 1,
});

interface Options {
  repository: StoryRepository;
  loadPeople: (ids: number[]) => Map<number, UserSummary>;
  loadMedia: (ids: number[]) => Map<number, MediaItem>;
  /** null unless it is a picture or video of this person. */
  findOwnMedia: (ownerId: number, id: number) => MediaItem | null;
  events: AppEvents;
  now: () => number;
}

export const createStoryService = ({ repository, loadPeople, loadMedia, findOwnMedia, events, now }: Options) => {
  const requireVisible = (id: number, viewerId: number): StoryRow => {
    const story = repository.findVisible(id, viewerId, now());
    if (!story) throw new NotFound();
    return story;
  };
  const mediaOf = (rows: StoryRow[]) => loadMedia(rows.flatMap((r) => r.mediaId ?? []));

  return {
    /** The viewer's own tray first, then people with something new, each part sorted by the latest story. */
    trays: (viewerId: number): StoryTray[] => {
      const active = repository.active(viewerId, now());
      const byAuthor = Map.groupBy(active, (s) => s.authorId);
      const media = mediaOf(active);
      const people = loadPeople([...byAuthor.keys()]);
      return [...byAuthor]
        .map(([authorId, rows]) => ({ authorId, rows, allSeen: rows.every((r) => r.isSeen), latest: rows.at(-1)!.createdAt }))
        .sort((a, b) =>
          Number(b.authorId === viewerId) - Number(a.authorId === viewerId)
          || Number(a.allSeen) - Number(b.allSeen)
          || b.latest - a.latest)
        .map(({ authorId, rows, allSeen }) => ({ author: people.get(authorId)!, stories: rows.map((r) => toStory(r, media)), allSeen }));
    },

    create: (authorId: number, input: Record<string, unknown>): Story => {
      const reader = createReader(input);
      const text = reader.text("text", { max: MAX_TEXT, optional: true }) || null;
      const background = reader.optionalOneOf("background", BACKGROUNDS);
      const mediaId = reader.id("mediaId");
      if (!text && mediaId === null) reader.fail("text", "required");
      reader.done();
      const media = mediaId === null ? null : findOwnMedia(authorId, mediaId);
      if (mediaId !== null && !media) throw new ValidationFailed({ mediaId: "invalid" });

      const createdAt = now();
      const id = repository.insert({
        authorId, mediaId, text, createdAt, expiresAt: createdAt + LIFETIME_MS,
        mediaUrl: media?.kind === "image" ? media.url : null,
        // A picture or video fills the whole story, so a background would never be seen.
        background: media ? null : background,
      });
      const story = requireVisible(id, authorId);
      return toStory(story, mediaOf([story]));
    },

    markSeen: (id: number, viewerId: number): void => {
      requireVisible(id, viewerId);
      repository.markSeen(id, viewerId);
    },
    delete: (id: number, viewerId: number): void => {
      const story = requireVisible(id, viewerId);
      if (story.authorId !== viewerId) throw new Forbidden();
      const urls = [...mediaOf([story]).values()].map((m) => m.url);
      repository.delete(id);
      events.emit({ type: "media.released", urls: story.mediaUrl ? [...urls, story.mediaUrl] : urls });
    },
  };
};
export type StoryService = ReturnType<typeof createStoryService>;
