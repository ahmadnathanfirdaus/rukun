import { LaunchedEffect, Modifier, remember, type Content, type ModifierChain } from "compose-typescript";
import { stringResource } from "../../resources/common/strings.ts";
import { messages } from "../shell/locals.ts";

/** Runs once the mouse, a finger, or the focus arrives, which is a little before the click. */
export const onIntent = (action: () => unknown): ModifierChain => Modifier.on("pointerenter", action).on("focusin", action);

/** Downloads a part that a click is about to need. */
export const preloadOnIntent = (part: { preload(): Promise<void> }): ModifierChain => onIntent(() => void part.preload());

/** Leaves a dialog out until it is opened for the first time. After that it stays, so it can also close with an animation. */
export const OnceOpened = (isOpen: boolean, dialog: Content) => {
  const seen = remember(() => ({ wasOpen: false }));
  seen.wasOpen ||= isOpen;
  if (seen.wasOpen) dialog();
};

/** Instead of a dialog whose code did not arrive. It has no place on the page, so the message shows up at the bottom. */
export const DialogMissing = (_error: unknown, retry: () => void) => {
  const message = { text: stringResource("load_failed"), action: { label: stringResource("retry"), onClick: retry } };
  LaunchedEffect(true, () => { messages.show(message); });
};
