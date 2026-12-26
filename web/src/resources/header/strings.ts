import { createStringResources } from "compose-typescript";
import en from "./values/strings.json";
import id from "./values-id/strings.json";

/** The two header buttons, and starting without a connection. Apart from the rest, because these are needed from the start. */
export const { stringResource } = createStringResources({ default: en, translations: { id } });
