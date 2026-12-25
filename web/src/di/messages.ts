import { createDraftStorage } from "../data/messages/draft-storage.ts";
import { createMessageApiRepository } from "../data/messages/message-api-repository.ts";
import { browserFileTools } from "../presentation/messages/attachments/file-tools.ts";
import { MessageStore } from "../presentation/messages/message-store.ts";
import { realtime, http } from "./network.ts";
import { unreadCounts } from "./notifications.ts";
import { session } from "./session.ts";

const viewerId = () => session.me.value?.id ?? 0;

export const messageStore = new MessageStore({
  live: realtime, repository: createMessageApiRepository(http), counts: unreadCounts, viewerId, drafts: createDraftStorage(viewerId),
  createUploads: async () => (await import("./uploads.ts")).createMediaUploads("message"), tools: browserFileTools,
});
