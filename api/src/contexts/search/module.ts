import type { CreateModule } from "../../shared/module.ts";
import { createCardLoader } from "../friends/person-cards.ts";
import { searchRoutes } from "./handler.ts";
import { createSearchRepository } from "./repository.ts";
import { createSearchService } from "./service.ts";

export const createSearchModule: CreateModule = ({ db, now, hydratePosts, summarizeGroups }) =>
  searchRoutes(createSearchService({
    repository: createSearchRepository(db), loadCards: createCardLoader(db, now), hydratePosts, summarizeGroups,
  }));
