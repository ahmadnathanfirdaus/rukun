import { DisposableEffect, mutableStateOf, rememberUpdatedState, visibleIn, type Content, type ModifierChain } from "compose-typescript";

const shown = mutableStateOf<Content | null>(null);

/** What the page that is open wants in the corner. Read by the shell, which keeps it above the bottom bar. */
export const pageAction = (): Content | null => shown.value;

/** Phones and tablets only: on wide screens the same button is in reach on the page itself. */
export const onSmallScreens: ModifierChain = visibleIn({ until: "lg" });

/** Puts the main action of a page into the corner of the screen, for as long as the page is open. */
export const PageAction = (content: Content) => {
  const latest = rememberUpdatedState(content);
  DisposableEffect(true, () => {
    const action = () => latest.value();
    shown.value = action;
    return () => { if (shown.value === action) shown.value = null; };
  });
};
