import { join } from "node:path";
import type { CreateModule, Dependencies } from "../../shared/module.ts";
import { generatedMediaRoutes } from "./generated/routes.ts";
import { mediaRoutes } from "./handler.ts";
import { createMediaRepository } from "./repository.ts";
import { createMediaService } from "./service.ts";
import { createMediaStorage } from "./storage.ts";
import { createMediaStore } from "./store.ts";
import { uploadRoutes } from "./uploads/handler.ts";
import { createPartialFiles } from "./uploads/partial-files.ts";
import { createUploadRepository } from "./uploads/repository.ts";
import { createUploadService } from "./uploads/service.ts";

const SWEEP_INTERVAL_MS = 60 * 60 * 1000;
/** Leaves the first moments after a start to the people who are waiting. */
const FIRST_SWEEP_MS = 60 * 1000;

/** Also used by tests, which move the clock and clean up by hand. */
export const createMediaServices = ({ db, config, now }: Pick<Dependencies, "db" | "config" | "now">) => {
  const repository = createMediaRepository(db);
  const storage = createMediaStorage(config.uploadsPath);
  const store = createMediaStore({ repository, storage, storageBytes: config.uploads.storageBytes, now });
  const uploads = createUploadService({
    db, store, now,
    repository: createUploadRepository(db),
    files: createPartialFiles(join(config.uploadsPath, "partial")),
    limits: config.uploads,
  });
  return {
    store, uploads,
    media: createMediaService({ repository, storage, store, maxImageBytes: config.uploads.maxBytes.image, now }),
    sweep: async (): Promise<void> => {
      await uploads.sweep();
      await store.sweep();
    },
  };
};

export const createMediaModule: CreateModule = (deps) => {
  const { store, uploads, media, sweep } = createMediaServices(deps);
  deps.events.on("media.released", ({ urls }) => void store.release(urls).catch(console.error));

  const cleanUp = () => void sweep().catch(console.error);
  setTimeout(cleanUp, FIRST_SWEEP_MS).unref();
  setInterval(cleanUp, SWEEP_INTERVAL_MS).unref();
  return { ...mediaRoutes(media), ...uploadRoutes(uploads), ...generatedMediaRoutes };
};
