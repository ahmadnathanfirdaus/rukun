import { compositionLocalOf } from "compose-typescript";
import { SnackbarHostState } from "compose-typescript/ui";
import type { Me } from "rukun-contract";

export const LocalMe = compositionLocalOf<Me>(() => {
  throw new Error("LocalMe is only available after signing in.");
});
/** The signed-in user. Safe everywhere below the shell. */
export const rememberMe = (): Me => LocalMe.current;

/** Short messages at the bottom of the screen: `messages.show("...")`. */
export const messages = new SnackbarHostState();
