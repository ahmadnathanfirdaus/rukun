import { Box, Element, Link, Modifier, remember, type Content, type MutableState } from "compose-typescript";
import { Colors, Popup, SkeletonListItem, Text } from "compose-typescript/ui";
import { RoundButton } from "../shared/buttons.ts";
import { Tones, Type } from "../theme/theme.ts";
import { UnreadBadge } from "./unread-marks.ts";
import { whenNear } from "./when-near.ts";

export interface HeaderPopupProps {
  icon: string | string[];
  /** Name of the panel. */
  title: string;
  /** Name of the button, including how much is unread. */
  buttonLabel: string;
  unread: number;
  isOpen: MutableState<boolean>;
  /** Downloads the content. Runs when a click on the button becomes likely. */
  preload: () => Promise<void>;
}
/** Round header button with a panel. Rows marked with `popupRow` can be walked through with the arrow keys. */
export const HeaderPopup = (p: HeaderPopupProps, content: Content) => {
  const { isOpen, preload } = p;
  const close = () => { isOpen.value = false; };
  Box({ modifier: Modifier.position("relative").then(remember(preload, () => whenNear(preload))) }, () => {
    RoundButton({
      label: p.buttonLabel, icon: p.icon, active: isOpen.value, onClick: () => { isOpen.value = !isOpen.value; },
      modifier: Modifier.attr("aria-haspopup", "dialog").attr("aria-expanded", String(isOpen.value)),
    });
    UnreadBadge(p.unread);
    Popup({ expanded: isOpen.value, onDismissRequest: close, label: p.title, align: "end", gap: 8, modifier: panel }, () => {
      // Takes the focus itself: the first row may still be loading, and nobody wants to land on a button by surprise.
      Element("div", { modifier: Modifier.css({ outline: "none" }).attr("autofocus", ""), attrs: { tabindex: -1 }, on: { keydown: walkRows } }, content);
    });
  });
};

/** While the content of a panel is on its way. */
export const PanelPlaceholder = () => {
  Element("div", { modifier: Modifier.fillMaxWidth().padding(8).attr("aria-hidden", "true") }, () => SkeletonListItem({ count: 5 }));
};

export const popupRow = Modifier.attr("data-popup-row", "");

/** From edge to edge on phones, and as wide as a menu elsewhere. */
const panel = Modifier.width("calc(100vw - 16px)").sm((m) => m.width(360)).padding(8).border(0, "transparent").borderRadius(8).shadow(Tones.popup)
  .css({ "scrollbar-width": "thin" });

const walkRows = (e: KeyboardEvent & { currentTarget: HTMLElement }) => {
  const rows = [...e.currentTarget.querySelectorAll<HTMLElement>("[data-popup-row]")];
  const at = rows.indexOf(document.activeElement as HTMLElement);
  const next = { ArrowDown: at + 1, ArrowUp: at < 0 ? -1 : at - 1, Home: 0, End: -1 }[e.key];
  if (next === undefined || !rows.length) return;
  e.preventDefault();
  rows.at(next % rows.length)!.focus();
};

/** Link to the full page, always in reach at the bottom of the panel. */
export const PopupFooter = (p: { href: string; label: string; popup: MutableState<boolean> }) => {
  Link({
    href: p.href,
    onClick: () => { p.popup.value = false; },
    modifier: popupRow.position("sticky", { bottom: -8 }).css({ display: "block", "text-align": "center", "text-decoration": "none", "margin-bottom": "-8px" })
      .background(Colors.surface).padding(12).hover((m) => m.background(Tones.hover)).focus((m) => m.css({ "outline-offset": "-2px" })),
  }, () => Text(p.label, { style: Type.strong }));
};
