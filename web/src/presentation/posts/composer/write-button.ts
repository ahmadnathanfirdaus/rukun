import { DisposableEffect, Icon, mutableStateOf, remember } from "compose-typescript";
import { ExtendedFloatingActionButton } from "compose-typescript/ui";
import { stringResource } from "../../../resources/posts/strings.ts";
import { Icons } from "../../shared/icons.ts";

/** Less than this is a finger that rests, not somebody who reads on. */
const STEP = 12;

/** In the corner of phones once the card for writing is out of sight. Only its icon while somebody scrolls on to read. */
export const WriteButton = (onClick: () => void) => {
  const isReading = remember(() => mutableStateOf(true));
  DisposableEffect(true, () => {
    let last = window.scrollY;
    const follow = () => {
      if (Math.abs(window.scrollY - last) < STEP) return;
      isReading.value = window.scrollY > last;
      last = window.scrollY;
    };
    window.addEventListener("scroll", follow, { passive: true });
    return () => window.removeEventListener("scroll", follow);
  });
  ExtendedFloatingActionButton({ text: stringResource("composer_write"), icon: () => Icon(Icons.edit, { size: 22 }), expanded: !isReading.value, onClick });
};
