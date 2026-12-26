import { Element, Modifier, Row, key } from "compose-typescript";
import { Colors } from "compose-typescript/ui";
import type { PostBackground } from "rukun-contract";
import { BACKGROUNDS } from "../../../domain/posts/post-draft.ts";
import { stringResource } from "../../../resources/posts/dialogs/strings.ts";
import { painted } from "../shared/backgrounds.ts";

/** Round color samples. `allowNone` adds a plain one for posts without a color. */
export const BackgroundPicker = (selected: PostBackground | null, onSelect: (background: PostBackground | null) => void, allowNone: boolean) => {
  Row({ modifier: Modifier.css({ gap: "8px" }).attr("role", "group").semantics(stringResource("composer_background")), wrap: true }, () => {
    if (allowNone) Sample(null, selected === null, onSelect);
    for (const background of BACKGROUNDS) key(background, () => Sample(background, selected === background, onSelect));
  });
};

const Sample = (background: PostBackground | null, isSelected: boolean, onSelect: (background: PostBackground | null) => void) => {
  const name = stringResource(background ? `background_${background}` : "composer_background_none");
  Element("button", {
    modifier: Modifier.size(32).borderRadius(8).padding(0).css({ cursor: "pointer" }).background(Colors.surfaceVariant)
      .then(background ? painted(background) : undefined).border(2, isSelected ? Colors.onSurface : "transparent"),
    attrs: { type: "button", "aria-label": name, title: name, "aria-pressed": String(isSelected) },
    on: { click: () => onSelect(background) },
  });
};
