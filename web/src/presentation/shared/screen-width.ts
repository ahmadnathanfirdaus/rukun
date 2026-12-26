import { DisposableEffect, mutableStateOf, remember, screenFrom, type Breakpoint } from "compose-typescript";

const queryOf = (name: Breakpoint): MediaQueryList | null => (typeof matchMedia === "function" ? matchMedia(screenFrom(name)) : null);

/** For a click that leads to something else on phones. */
export const isAtLeast = (name: Breakpoint): boolean => queryOf(name)?.matches ?? true;

/** For parts that are built in another way on phones. What only looks different belongs into CSS: Modifier.md() or visibleIn(). */
export const rememberIsAtLeast = (name: Breakpoint): boolean => {
  const matches = remember(name, () => mutableStateOf(isAtLeast(name)));
  DisposableEffect(name, () => {
    const query = queryOf(name);
    if (!query) return;
    const update = () => { matches.value = query.matches; };
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  });
  return matches.value;
};
