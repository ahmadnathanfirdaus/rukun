import { Modifier } from "compose-typescript";

const VARIABLE = "--chat-keyboard";
/** How much of the screen the on-screen keyboard covers, inside an element with `followKeyboard`. */
export const KEYBOARD_INSET = `var(${VARIABLE}, 0px)`;

const measure = (el: HTMLElement): (() => void) | void => {
  const viewport = window.visualViewport;
  if (!viewport) return;
  const update = () => {
    // Zooming in makes the visible part smaller as well.
    const covered = viewport.scale > 1.01 ? 0 : Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
    el.style.setProperty(VARIABLE, `${Math.round(covered)}px`);
  };
  viewport.addEventListener("resize", update);
  viewport.addEventListener("scroll", update);
  update();
  return () => {
    viewport.removeEventListener("resize", update);
    viewport.removeEventListener("scroll", update);
  };
};
/** Phones lay the keyboard over the page without making it smaller, which would hide the text field at the bottom. */
export const followKeyboard = Modifier.attach({ name: "followKeyboard", value: null, setup: measure });
