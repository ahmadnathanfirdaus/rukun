import { createStringResources } from "compose-typescript";
import id from "./values/strings.json";
import en from "./values-en/strings.json";

/** The two header buttons, and starting without a connection. Apart from the rest, because these are needed from the start. */
export const { stringResource } = createStringResources({ default: id, translations: { en } });
