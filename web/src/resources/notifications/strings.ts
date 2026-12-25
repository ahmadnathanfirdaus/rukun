import { createStringResources } from "compose-typescript";
import id from "./values/strings.json";
import en from "./values-en/strings.json";

/** Words of the notifications, including one sentence per kind. */
export const { stringResource, getString } = createStringResources({ default: id, translations: { en } });
