import { Element, Icon, Modifier, flushSync } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import { stringResource } from "../../../resources/posts/strings.ts";
import { Tones, Type } from "../../theme/theme.ts";
import type { FeedViewModel } from "./feed-view-model.ts";

const UP = "M12 19V5M6 11l6-6 6 6";

/** Stays below the header while scrolling. Pressing it adds the new posts and goes to the first one. */
export const NewerPosts = (vm: FeedViewModel) => {
  const count = vm.newer.value.length;
  // Always there, because screen readers only announce changes in a part they already know.
  Element("div", {
    modifier: Modifier.position("sticky", { top: "calc(var(--k-side-top, 0px) + 8px)" }).zIndex(10)
      .css({ "align-self": "center", display: count ? "block" : "contents" }),
    attrs: { role: "status" },
  }, () => {
    if (!count) return;
    Element("button", {
      modifier: Modifier.css({ display: "inline-flex", "align-items": "center", gap: "6px", border: "0", cursor: "pointer" }).heightIn({ min: 40 })
        .padding({ horizontal: 16 }).borderRadius(999).background(Colors.primary).color(Colors.onPrimary).shadow(Tones.popup),
      attrs: { type: "button" },
      on: {
        click: () => {
          vm.showNewer();
          // The list keeps what was being read in place. It has to do that first, or it would undo the way up.
          flushSync();
          scrollTo({ top: 0 });
        },
      },
    }, () => {
      Icon(UP, { size: 18 });
      Text(count === 1 ? stringResource("feed_newer_one") : stringResource("feed_newer", count), { style: Type.strong });
    });
  });
};
