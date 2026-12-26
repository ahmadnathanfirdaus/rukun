import { DisposableEffect, Element, Icon, Modifier, rememberElementRef } from "compose-typescript";
import { Colors, IconButton } from "compose-typescript/ui";
import { stringResource } from "../../resources/search/box/strings.ts";
import { Icons } from "../shared/icons.ts";
import { isWide, type SearchBoxState } from "./search-box-state.ts";

export const SEARCH_LENGTH = 100;

// The same measures as SearchBar of the framework, so nothing moves when that takes over.
const LENS = ["M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14", "M16 16l4.5 4.5"];
const inline = Modifier.css({
  position: "relative", inset: "auto", margin: "0", padding: "0", border: "0", overflow: "visible", width: "100%", height: "auto", display: "block",
  background: "none", color: "inherit",
});
const covering = inline.css({ position: "fixed", inset: "0", height: "100dvh", background: Colors.surface, color: Colors.onSurface, "z-index": "70" })
  .lg((m) => m.css({ position: "relative", inset: "auto", height: "auto", background: "none", color: "inherit" }));
const bar = Modifier.css({ display: "flex", "align-items": "center" }).fillMaxWidth().heightIn({ min: 44 }).borderRadius("999px")
  .background(Colors.surfaceVariant).color(Colors.onSurface);
const coveringBar = bar.css({ "min-height": "56px", "border-radius": "0", background: "none", "border-bottom": `1px solid ${Colors.outline}` })
  .lg((m) => m.css({ "min-height": "44px", "border-radius": "999px", background: Colors.surfaceVariant, "border-bottom": "0" }));
const lens = Modifier.css({ display: "grid", "place-items": "center", "flex-shrink": "0" }).width(44).color(Colors.muted);
const field = Modifier.css({ flex: "1 1 0", "min-width": "0", border: "0", background: "none", "border-radius": "inherit", "align-self": "stretch" })
  .padding({ top: 8, right: 8, bottom: 8, left: 0 });

/** Looks like the search field and takes what is typed, for as long as the search itself is on its way. Enter searches already. */
export const SearchStandIn = (box: SearchBoxState, onSearch: (query: string) => void) => {
  const expanded = box.expanded.value;
  const label = stringResource("search_label");
  const root = rememberElementRef();
  DisposableEffect(expanded, () => {
    if (!expanded || isWide()) return;
    // Above everything, wherever the header is.
    root.current?.showPopover?.();
    return () => root.current?.hidePopover?.();
  });

  Element("search", {
    ref: root, modifier: expanded ? covering : inline, attrs: { popover: "manual" },
    on: {
      focusout: (e) => {
        const to = e.relatedTarget as Node | null;
        if (to && !box.frame.current?.contains(to)) box.setExpanded(false);
      },
      keydown: (e) => {
        // Safari ends a word before it tells about the Enter that did so, and only the old code says that.
        if (e.isComposing || e.keyCode === 229 || (e.key !== "Enter" && e.key !== "Escape")) return;
        e.preventDefault();
        const query = box.text.value.trim();
        if (e.key === "Escape") box.setExpanded(false);
        else if (query && e.target === box.standIn.current) onSearch(query);
      },
    },
  }, () => {
    Element("div", { modifier: expanded ? coveringBar : bar }, () => {
      if (expanded) {
        IconButton({ contentDescription: stringResource("search_close"), onClick: () => box.setExpanded(false), size: 44, modifier: Modifier.lg((m) => m.css({ display: "none" })) }, () => {
          Icon(Icons.back);
        });
      }
      Element("span", { modifier: expanded ? lens.css({ display: "none" }).lg((m) => m.css({ display: "grid" })) : lens }, () => Icon(LENS, { size: 18 }));
      Element("input", {
        ref: box.standIn, modifier: field, value: box.text.value,
        attrs: {
          type: "text", role: "combobox", "aria-label": label, "aria-expanded": "false", "aria-autocomplete": "list", "aria-haspopup": "listbox",
          placeholder: label, inputmode: "search", enterkeyhint: "search", autocomplete: "off", maxlength: SEARCH_LENGTH,
        },
        on: {
          input: (e) => { box.text.value = e.currentTarget.value; },
          focus: () => {
            box.expanded.value = true;
            box.load();
          },
          // Not for a finger: the field must not be replaced between touching it and letting go.
          pointerenter: (e) => { if (e.pointerType !== "touch") box.load(); },
          compositionstart: () => { box.isComposing = true; },
          compositionend: () => { box.isComposing = false; },
        },
      });
    });
  });
};
