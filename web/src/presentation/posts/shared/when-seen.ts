import { Element, Modifier, mutableStateOf, remember, type Content } from "compose-typescript";
import { onSeen } from "./on-seen.ts";

/** Composes the content once this place is on the screen. */
export const WhenSeen = (content: Content) => {
  const isSeen = remember(() => mutableStateOf(false));
  if (isSeen.value) content();
  else Element("div", { modifier: Modifier.height(1).then(onSeen(() => { isSeen.value = true; })), attrs: { "aria-hidden": "true" } });
};
