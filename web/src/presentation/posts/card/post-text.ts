import {
  Element, FocusRequester, Link, Modifier, flushSync, key, mutableStateOf, remember, rememberSaveable, type ModifierChain, type TextStyle,
} from "compose-typescript";
import { Colors, RichText, Text } from "compose-typescript/ui";
import { foldText, splitText, type TextPart } from "../../../domain/posts/post-text.ts";
import { stringResource } from "../../../resources/posts/strings.ts";
import { Type } from "../../theme/theme.ts";
import { textButton } from "../shared/look.ts";

/** Text with links and hashtags. Long text is folded, except where the post is the whole page. */
export const PostText = (text: string, p: { full?: boolean; style?: TextStyle; modifier?: ModifierChain } = {}) => {
  const expanded = rememberSaveable(() => mutableStateOf(p.full ?? false));
  const folded = expanded.value ? null : foldText(text);
  const whole = remember(() => new FocusRequester());
  RichText({ as: "p", style: p.style ?? Type.body, modifier: Modifier.fillMaxWidth().css({ "white-space": "pre-wrap", outline: "none" }).focusRequester(whole).then(p.modifier) }, () => {
    splitText(folded ?? text).forEach((part, i) => key(i, () => Part(part)));
    if (folded === null) return;
    Text("… ");
    Element("button", {
      modifier: textButton.css({ display: "inline", padding: "0", "font-weight": "600" }),
      attrs: { type: "button" }, text: stringResource("post_more"),
      on: {
        click: () => {
          expanded.value = true;
          flushSync();
          // This button is gone now, and the rest of the text comes next.
          whole.requestFocus({ preventScroll: true });
        },
      },
    });
  });
};

const Part = (part: TextPart) => {
  if (part.kind === "text") return Text(part.text);
  const href = part.kind === "hashtag" ? `/search?q=${encodeURIComponent(part.text)}` : part.text;
  const look = Modifier.color(`var(--post-link, ${Colors.primary})`).css({ "text-decoration": part.kind === "link" ? "underline" : "none" }).hover((m) => m.css({ "text-decoration": "underline" }));
  Link({ href, newTab: part.kind === "link", modifier: look }, () => Text(part.text));
};
