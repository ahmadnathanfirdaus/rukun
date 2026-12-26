import { DisposableEffect, LocalRouter, lazyComposable, mutableStateOf, remember } from "compose-typescript";
import { deviceSettings } from "../../di/device.ts";
import { OnceOpened } from "../shared/on-demand.ts";

const ShortcutList = lazyComposable(() => import("./shortcut-list.ts").then((m) => m.ShortcutList), { error: () => {} });

const isTyping = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement && (target.isContentEditable || target.matches("input, textarea, select") || target.closest("dialog, [role=menu]") !== null);

/** Single keys, unless somebody is typing or turned them off in the settings. */
export const KeyboardShortcuts = () => {
  const router = LocalRouter.current;
  const isListOpen = remember(() => mutableStateOf(false));
  const { hasShortcuts } = deviceSettings.current.value;
  DisposableEffect(hasShortcuts, () => {
    if (!hasShortcuts) return;
    const actions: Record<string, () => void> = {
      "/": () => document.querySelector<HTMLElement>("header search input")?.focus(),
      "?": () => { isListOpen.value = true; },
      h: () => router.navigate(router.href("/")),
      m: () => router.navigate(router.href("/messages")),
      n: () => router.navigate(router.href("/notifications")),
    };
    const onKey = (e: KeyboardEvent) => {
      const action = actions[e.key];
      if (!action || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || isTyping(e.target)) return;
      e.preventDefault();
      action();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });
  OnceOpened(isListOpen.value, () => ShortcutList({ open: isListOpen.value, onDismiss: () => { isListOpen.value = false; } }));
};
