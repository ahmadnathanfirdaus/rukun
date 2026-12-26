import { Alignment, Arrangement, Column, Element, Modifier, Row, type Content } from "compose-typescript";
import { Colors } from "compose-typescript/ui";

/** Scaffold sets this to the height of the header, notch included. */
const BELOW_HEADER = "var(--k-side-top)";
const sticky = Modifier.position("sticky", { top: BELOW_HEADER }).height(`calc(100dvh - ${BELOW_HEADER})`).verticalScroll()
  .css({ "scrollbar-width": "thin", "flex-shrink": "0" }).padding({ vertical: 16, horizontal: 8 });

/** One centered column, used by the feed, a profile, or a single post. */
export const CenterColumn = (content: Content, maxWidth = 590) => {
  Column({ modifier: Modifier.fillMaxWidth(), horizontalAlignment: Alignment.CenterHorizontally }, () => {
    Column({
      modifier: Modifier.fillMaxWidth().widthIn({ max: maxWidth }).padding({ vertical: 16 }).css({ "padding-inline": "min(16px, 2vw)" }),
      verticalArrangement: Arrangement.spacedBy(16),
    }, content);
  });
};

/** Menu on the left with a title, and wide content next to it. Used by friends, groups, events, and marketplace. */
export const SidebarPage = (sidebar: Content, content: Content) => {
  Element("div", { modifier: Modifier.fillMaxWidth().lg((m) => m.css({ display: "flex" })) }, () => {
    Element("aside", {
      modifier: Modifier.fillMaxWidth().background(Colors.surface).padding(12)
        .lg((m) => m.width(340).css({ position: "sticky", top: BELOW_HEADER, height: `calc(100dvh - ${BELOW_HEADER})`, "overflow-y": "auto", "flex-shrink": "0" })),
    }, sidebar);
    Element("div", { modifier: Modifier.weight(1).padding({ vertical: 20 }).css({ "padding-inline": "clamp(8px, 2vw, 32px)" }) }, content);
  });
};

/** Home layout: shortcuts, feed, contacts. The sides disappear on narrow screens. */
export const ThreeColumns = (left: Content, center: Content, right: Content) => {
  Row({ modifier: Modifier.fillMaxWidth(), horizontalArrangement: Arrangement.SpaceBetween }, () => {
    // Not a landmark of its own: the menu in it already is one.
    Element("div", { modifier: sticky.width(300).css({ display: "none" }).lg((m) => m.css({ display: "grid", gap: "20px", "align-content": "start" })) }, left);
    Element("div", { modifier: Modifier.weight(1) }, center);
    Element("aside", { modifier: sticky.width(300).css({ display: "none" }).xl((m) => m.css({ display: "grid", gap: "20px", "align-content": "start" })) }, right);
  });
};
