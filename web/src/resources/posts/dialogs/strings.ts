import { createStringResources } from "compose-typescript";
import en from "./values/strings.json";
import id from "./values-id/strings.json";

/** Words of the composers, and of the dialogs around a post. Downloaded with them. */
export const { stringResource, getString } = createStringResources({ default: en, translations: { id } });
