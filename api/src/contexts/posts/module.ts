import type { CreateModule } from "../../shared/module.ts";
import { createPostAccess } from "./access.ts";
import { postRoutes } from "./handler.ts";
import { createPostRepository } from "./repository.ts";
import { createPostService } from "./service.ts";

export const createPostsModule: CreateModule = (deps) =>
  postRoutes(createPostService(createPostRepository(deps.db), createPostAccess(deps.db), deps));
