import { LaunchedEffect, Row, Arrangement, Alignment, rememberViewModel, ViewModel, Pager, Link, Modifier } from "compose-typescript";
import { Carousel, Colors, Text } from "compose-typescript/ui";
import type { PersonCard } from "rukun-contract";
import type { PeopleRepository } from "../../domain/people/people.ts";
import { stringResource } from "../../resources/people/strings.ts";
import { Card } from "../shared/card.ts";
import { Type } from "../theme/theme.ts";
import { PersonTile } from "./person-tile.ts";

const HOW_MANY = 12;

class PeopleToKnowViewModel extends ViewModel {
  readonly people: Pager<PersonCard>;
  constructor(people: Pick<PeopleRepository, "suggestions">) {
    super();
    this.people = new Pager({ scope: this.viewModelScope, itemKey: (p) => p.id, autoStart: false, source: (cursor, signal) => people.suggestions({ cursor, signal }) });
  }
}

/** A row of suggestions between the posts. When there are none, or they do not arrive, nobody misses it. */
export const PeopleToKnow = (people: Pick<PeopleRepository, "suggestions">) => {
  const vm = rememberViewModel(() => new PeopleToKnowViewModel(people));
  LaunchedEffect(vm, () => { vm.people.refresh(); });
  const items = vm.people.items.slice(0, HOW_MANY);
  if (!items.length) return;
  Card(() => {
    Row({ modifier: Modifier.fillMaxWidth(), verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.SpaceBetween }, () => {
      Text(stringResource("suggestions_title"), { as: "h2", style: Type.title });
      Link({ href: "/friends", modifier: Modifier.color(Colors.primaryText) }, () => Text(stringResource("suggestions_all"), { style: Type.body }));
    });
    Carousel({
      label: stringResource("suggestions_title"), items, itemKey: (p) => p.id, itemWidth: 176, gap: 12, previousLabel: stringResource("suggestions_previous"), nextLabel: stringResource("suggestions_next"),
    }, (person) => PersonTile(person));
  });
};
