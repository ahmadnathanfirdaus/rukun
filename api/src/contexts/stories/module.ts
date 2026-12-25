import type { CreateModule } from "../../shared/module.ts";
import { findOwnMedia, loadMedia } from "../../shared/media.ts";
import { loadPeople } from "../../shared/people.ts";
import { storyRoutes } from "./handler.ts";
import { createStoryRepository } from "./repository.ts";
import { createStoryService } from "./service.ts";

export const createStoriesModule: CreateModule = ({ db, events, now }) =>
  storyRoutes(createStoryService({
    repository: createStoryRepository(db),
    loadPeople: (ids) => loadPeople(db, ids),
    loadMedia: (ids) => loadMedia(db, ids),
    findOwnMedia: (ownerId, id) => findOwnMedia(db, ownerId, id, ["image", "video"]),
    events, now,
  }));
