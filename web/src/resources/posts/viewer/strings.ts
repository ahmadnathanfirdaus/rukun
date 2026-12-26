import { createStringResources } from "compose-typescript";
import en from "./values/strings.json";
import id from "./values-id/strings.json";

/** Words of the photo viewer, the video player, and the story viewer. Downloaded with them. */
export const { stringResource, getString } = createStringResources({ default: en, translations: { id } });
