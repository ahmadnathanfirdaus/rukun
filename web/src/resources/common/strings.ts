import { createStringResources } from "compose-typescript";
import en from "./values/strings.json";
import id from "./values-id/strings.json";

/** Words shared by every feature. Each feature has its own folder like this one. */
export const { stringResource, getString } = createStringResources({ default: en, translations: { id } });
