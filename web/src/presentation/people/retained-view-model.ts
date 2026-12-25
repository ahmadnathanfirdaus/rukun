import { retain, type ViewModel } from "compose-typescript";

/**
 * Like rememberViewModel(), but the lists in it are still there when someone comes back with the back button. Only then
 * can the page be as long as it was, and scroll to where they were reading. `key` is what the page is about.
 */
export const rememberRetainedViewModel = <T extends ViewModel>(key: string, create: () => T): T =>
  retain(key, create, { onRelease: (vm) => vm.clear() });
