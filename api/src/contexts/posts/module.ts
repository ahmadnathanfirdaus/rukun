import type { CreateModule } from "../../shared/module.ts";
import { createPostAccess } from "./access.ts";
import { postRoutes } from "./handler.ts";
import { createPostRepository } from "./repository.ts";
import { createPostService } from "./service.ts";

export const createPostsModule: CreateModule = (deps) => {
  const service = createPostService(createPostRepository(deps.db), createPostAccess(deps.db), deps);
  // Checks for itself that this person may delete the post.
  deps.events.on("post.rejected", ({ postId, actorId }) => void service.delete(postId, actorId));
  return postRoutes(service);
};
