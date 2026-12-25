import { Modifier, type ModifierChain } from "compose-typescript";

/** Runs when a click becomes likely, to download what it will need. `load` has to be fine with being called often. */
export const whenNear = (load: () => unknown): ModifierChain => {
  const start = () => void load();
  return Modifier.on("pointerenter", start).on("focusin", start).on("touchstart", start);
};
