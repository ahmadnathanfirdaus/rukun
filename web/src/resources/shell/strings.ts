import { createStringResources } from "compose-typescript";
import id from "./values/strings.json";
import en from "./values-en/strings.json";

/** Frame of the app: header, account menu, sign-in. */
export const { stringResource, getString } = createStringResources({ default: id, translations: { en } });
