import { LocalRouter, remember } from "compose-typescript";

export type Navigate = (path: string, options?: { replace?: boolean }) => void;

/** Opens a path within the app, in the current language. For use inside event handlers and ViewModels. */
export const rememberNavigate = (): Navigate => {
  const router = LocalRouter.current;
  return remember(router, () => (path: string, options?: { replace?: boolean }) => router.navigate(router.href(path), options));
};

/** New values for the address; null takes one out. */
export type QueryChange = Record<string, string | null>;

/** Changes parts of the address and keeps the rest. Replaces the entry, so the back button leaves the page instead of undoing letters. */
export const rememberQueryChange = (): ((change: QueryChange) => void) => {
  const router = LocalRouter.current;
  return remember(router, () => (change: QueryChange) => {
    const address = new URL(location.href);
    for (const [name, value] of Object.entries(change)) {
      if (value === null) address.searchParams.delete(name);
      else address.searchParams.set(name, value);
    }
    router.navigate(address.href, { replace: true });
  });
};
