import { createStringResources } from "compose-typescript";
import id from "./values/strings.json";
import en from "./values-en/strings.json";

/** Words of the chats and the contact list. */
export const { stringResource, getString } = createStringResources({ default: id, translations: { en } });
