import { createStringResources } from "compose-typescript";
import en from "./values/strings.json";
import id from "./values-id/strings.json";

/** Words of the notifications, including one sentence per kind. */
export const { stringResource, getString } = createStringResources({ default: en, translations: { id } });
