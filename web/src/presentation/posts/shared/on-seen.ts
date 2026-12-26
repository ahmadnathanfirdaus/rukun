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

/** Tells whenever the element comes onto the screen or leaves it. */
export const onInView = (action: (isInView: boolean) => void): ModifierChain => Modifier.attach<(isInView: boolean) => void>({
  name: "on-in-view", value: action,
  setup: (element, read) => {
    const observer = new IntersectionObserver((entries) => read()(entries.at(-1)!.isIntersecting));
    observer.observe(element);
    return () => observer.disconnect();
  },
});
