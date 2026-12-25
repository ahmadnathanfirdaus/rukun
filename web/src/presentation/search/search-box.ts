import { DisposableEffect, Element, Modifier, remember, visibleIn } from "compose-typescript";
import { searchPath } from "../../domain/search/search.ts";
import { stringResource } from "../../resources/search/box/strings.ts";
import { RoundButton } from "../shared/buttons.ts";
import { Icons } from "../shared/icons.ts";
import { SearchBoxState, type SearchFieldProps, type SearchFieldView } from "./search-box-state.ts";
import { SearchStandIn } from "./search-stand-in.ts";

export interface SearchBoxProps extends SearchFieldProps {
  /** Downloads the search itself. Called when someone goes to the field or its button. */
  loadField: () => Promise<SearchFieldView>;
}

/** A field in the header on wide screens. On narrow ones a button, which opens a search over the whole screen. */
export const SearchBox = ({ current, onOpen, loadField }: SearchBoxProps) => {
  const box = remember(() => new SearchBoxState(current, loadField));
  const expanded = box.expanded.value;
  DisposableEffect(current, () => {
    box.text.value = current;
    // Someone who has just searched often does so again.
    if (current) box.load();
  });
  /** Works before the search is there, which then still remembers it. */
  const search = (query: string) => {
    box.text.value = query;
    box.missed = query;
    box.setExpanded(false);
    onOpen(searchPath(query));
    box.load();
  };

  if (!expanded) {
    RoundButton({
      label: stringResource("search_label"), icon: Icons.search, onClick: box.open,
      modifier: Modifier.ref(box.opener).on("pointerenter", box.load).on("focusin", box.load).then(visibleIn({ until: "lg", display: "inline-flex" })),
    });
  }
  Element("div", { ref: box.frame, modifier: Modifier.css({ display: expanded ? "block" : "none" }).lg((m) => m.css({ display: "block", width: "260px" })) }, () => {
    if (box.hasStandIn.value) SearchStandIn(box, search);
    const Field = box.field.value;
    if (Field) Field(box, { current, onOpen });
  });
};
