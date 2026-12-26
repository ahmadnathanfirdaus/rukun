import { createStringResources } from "compose-typescript";
import en from "./values/strings.json";
import id from "./values-id/strings.json";

/** Frame of the app: header, account menu, sign-in. */
export const { stringResource, getString } = createStringResources({ default: en, translations: { id } });
