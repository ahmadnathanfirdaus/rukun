import { Column, Image, Modifier, key } from "compose-typescript";
import { Colors, HighlightedText, SearchSuggestion, SearchSuggestionList, Text } from "compose-typescript/ui";
import type { PersonCard } from "rukun-contract";
import { stringResource } from "../../resources/search/strings.ts";
import { rememberMutualText } from "../people/people-texts.ts";
import { Avatar } from "../shared/avatar.ts";
import { Icons } from "../shared/icons.ts";
import { Type } from "../theme/theme.ts";
import { OptionIcon, optionLook } from "./option-look.ts";
import type { Found } from "./search-box-view-model.ts";

export interface SuggestionListProps {
  query: string;
  found: readonly Found[];
  onOpen: (path: string) => void;
  onSearch: (query: string) => void;
}

/** People and groups that match the typed text, and the search itself, which also works without them. */
export const SuggestionList = ({ query, found, onOpen, onSearch }: SuggestionListProps) => {
  SearchSuggestionList({ label: stringResource("search_suggestions") }, () => {
    for (const option of found) {
      if (option.kind === "person") {
        const { person } = option;
        key(`person-${person.id}`, () => SearchSuggestion({ modifier: optionLook, leadingIcon: () => Avatar(person, { size: 36 }), onClick: () => onOpen(`/${person.username}`) }, () => {
          OptionText(person.name, query, rememberPersonNote(person));
        }));
      } else {
        const { group } = option;
        key(`group-${group.id}`, () => SearchSuggestion({ modifier: optionLook, leadingIcon: () => GroupPicture(group.coverUrl), onClick: () => onOpen(`/groups/${group.slug}`) }, () => {
          OptionText(group.name, query, stringResource("suggestion_group"));
        }));
      }
    }
    key("search", () => SearchSuggestion({ modifier: optionLook, leadingIcon: () => OptionIcon(Icons.search), onClick: () => onSearch(query) }, () => {
      Text(stringResource("search_for", query), { style: Type.strong, maxLines: 1, modifier: Modifier.weight(1) });
    }));
  });
};

const rememberPersonNote = (person: PersonCard): string | null =>
  person.relationship === "friends" ? stringResource("suggestion_friend")
    : person.mutualFriendCount ? rememberMutualText(person.mutualFriendCount)
    : null;

const OptionText = (title: string, query: string, note: string | null) => {
  Column({ modifier: Modifier.weight(1) }, () => {
    HighlightedText(title, { query, ...Type.body, maxLines: 1 });
    if (note) Text(note, { style: Type.small, color: Colors.muted });
  });
};

const GroupPicture = (src: string) => Image({
  src, contentDescription: "", width: 36, height: 36, contentScale: "cover",
  modifier: Modifier.size(36).borderRadius(8).background(Colors.surfaceVariant).css({ "flex-shrink": "0" }),
});
