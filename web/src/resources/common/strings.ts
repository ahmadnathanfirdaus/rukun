import { createStringResources } from "compose-typescript";
import id from "./values/strings.json";
import en from "./values-en/strings.json";

/** Words shared by every feature. Each feature has its own folder like this one. */
export const { stringResource, getString } = createStringResources({ default: id, translations: { en } });
