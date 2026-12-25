import { createStringResources } from "compose-typescript";
import id from "./values/strings.json";
import en from "./values-en/strings.json";

/** Words of the posts feature: feed, comments, composer, and stories. */
export const { stringResource, getString } = createStringResources({ default: id, translations: { en } });
