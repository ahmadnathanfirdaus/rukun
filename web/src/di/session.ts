import { createSessionApiRepository } from "../data/session/session-api-repository.ts";
import { SessionViewModel } from "../presentation/shell/session-view-model.ts";
import { http, realtime } from "./network.ts";
import { forgetDevice } from "./notifications.ts";

/** Lives as long as the tab, unlike the ViewModels of single pages. */
export const session = new SessionViewModel(createSessionApiRepository(http), realtime, forgetDevice);
