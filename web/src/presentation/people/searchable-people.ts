import { Element, Modifier } from "compose-typescript";
import { Colors, TextField } from "compose-typescript/ui";
import { stringResource } from "../../resources/people/strings.ts";
import { PagedItems } from "../shared/paged-items.ts";
import { EmptyState } from "../shared/states.ts";
import { Tones } from "../theme/theme.ts";
import type { PeopleList } from "./people-list.ts";
import { PersonRow } from "./person-row.ts";

/** Search field with matching people below it. */
export const SearchablePeople = (people: PeopleList, emptyTitle: string) => {
  const { query, pager } = people.visible.value;
  Element("search", { modifier: Modifier.fillMaxWidth().widthIn({ max: 420 }) }, () => {
    TextField({
      type: "search", label: stringResource("search_friends"), hideLabel: true, placeholder: stringResource("search_friends"), autocomplete: "off", maxLength: 80,
      value: people.query.value, onValueChange: (text) => people.search(text),
    });
  });
  PagedItems({
    pager, label: stringResource("tab_friends"), columns: { base: 1, md: 2 }, gap: 12,
    empty: () => EmptyState({ icon: "friends", title: query ? stringResource("search_none", query) : emptyTitle }),
  }, (person) => {
    Element("div", {
      modifier: Modifier.border(1, Colors.outline).borderRadius(8).padding({ horizontal: 12, vertical: 6 }).css({ "min-width": "0" }).hover((m) => m.background(Tones.hover)),
    }, () => PersonRow(person));
  });
};
