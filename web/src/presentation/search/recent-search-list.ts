import { Alignment, Arrangement, Element, Icon, Modifier, Row, flushSync, key, rememberElementRef } from "compose-typescript";
import { Button, Colors, FieldIconButton, SearchSuggestion, SearchSuggestionList, Text } from "compose-typescript/ui";
import { stringResource } from "../../resources/search/strings.ts";
import { Icons } from "../shared/icons.ts";
import { Type } from "../theme/theme.ts";
import { OPTION_HEIGHT, OptionIcon, optionLook } from "./option-look.ts";

const CLOCK = ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18", "M12 7v5l3.5 2"];

export interface RecentSearchListProps {
  searches: string[];
  onSearch: (query: string) => void;
  onForget: (query: string) => void;
  onForgetAll: () => void;
}

/**
 * Earlier searches. The buttons that remove one lie next to the list instead of in it, because an option cannot hold
 * a control of its own. Tab reaches them from the text field.
 */
export const RecentSearchList = ({ searches, onSearch, onForget, onForgetAll }: RecentSearchListProps) => {
  const buttons = rememberElementRef();
  if (!searches.length) {
    Text(stringResource("recent_empty"), { as: "p", style: Type.body, color: Colors.muted, textAlign: "center", modifier: Modifier.padding(16) });
    return;
  }
  /** Someone who used the keyboard goes on with the next button, or with the text once nothing is left. */
  const forget = (index: number) => {
    const column = buttons.current!;
    const field = column.closest("search")?.querySelector("input");
    const hadFocus = column.contains(document.activeElement);
    onForget(searches[index]);
    flushSync();
    if (!hadFocus) return;
    const left = column.isConnected ? [...column.querySelectorAll("button")] : [];
    (left[Math.min(index, left.length - 1)] ?? field)?.focus();
  };

  Row({ modifier: Modifier.fillMaxWidth().padding({ left: 8 }), verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.SpaceBetween }, () => {
    Text(stringResource("recent_title"), { style: Type.title });
    Button({ variant: "text", size: "small", onClick: onForgetAll }, () => Text(stringResource("recent_clear"), { style: Type.small }));
  });
  Row({ modifier: Modifier.fillMaxWidth() }, () => {
    SearchSuggestionList({ label: stringResource("recent_title"), modifier: Modifier.weight(1) }, () => {
      for (const text of searches) {
        key(text, () => SearchSuggestion({ modifier: optionLook, leadingIcon: () => OptionIcon(CLOCK), onClick: () => onSearch(text) }, () => {
          Text(text, { style: Type.strong, maxLines: 1, modifier: Modifier.weight(1) });
        }));
      }
    });
    Element("div", { ref: buttons, modifier: Modifier.css({ "flex-shrink": "0" }) }, () => {
      for (const [index, text] of searches.entries()) {
        key(text, () => FieldIconButton({
          contentDescription: stringResource("recent_forget", text), onClick: () => forget(index), modifier: Modifier.height(OPTION_HEIGHT).color(Colors.muted),
        }, () => Icon(Icons.close, { size: 18 })));
      }
    });
  });
};
