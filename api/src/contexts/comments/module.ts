import type { CreateModule } from "../../shared/module.ts";
import { loadPeople } from "../../shared/people.ts";
import { createPostAccess } from "../posts/access.ts";
import { createCommentAccess } from "./access.ts";
import { commentRoutes } from "./handler.ts";
import { createCommentRepository } from "./repository.ts";
import { createCommentService } from "./service.ts";

export const createCommentsModule: CreateModule = ({ db, events, now }) =>
  commentRoutes(createCommentService({
    repository: createCommentRepository(db),
    requirePost: createPostAccess(db),
    requireComment: createCommentAccess(db),
    loadPeople: (ids) => loadPeople(db, ids),
    events, now,
  }));
