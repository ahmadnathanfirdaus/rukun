import { createStringResources } from "compose-typescript";
import en from "./values/strings.json";
import id from "./values-id/strings.json";

/** Words of the chats and the contact list. */
export const { stringResource, getString } = createStringResources({ default: en, translations: { id } });
