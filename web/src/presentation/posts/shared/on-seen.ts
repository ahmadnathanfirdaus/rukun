import { Modifier, type ModifierChain } from "compose-typescript";

/** Runs `action` the first time the element is on the screen. Never while it is hidden, such as a side column on a phone. */
export const onSeen = (action: () => void): ModifierChain => Modifier.attach<() => void>({
  name: "on-seen", value: action,
  setup: (element, read) => {
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      read()();
    });
    observer.observe(element);
    return () => observer.disconnect();
  },
});
