import { Element, Modifier, type ModifierChain } from "compose-typescript";
import { Colors } from "compose-typescript/ui";
import { Type } from "../../theme/theme.ts";

export interface MessageFieldProps {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  modifier?: ModifierChain;
}

/** Text area that grows with its content and gets the focus when its dialog opens. */
export const MessageField = (p: MessageFieldProps) => {
  Element("textarea", {
    modifier: Modifier.fillMaxWidth().heightIn({ min: 110, max: 360 }).padding(10).border(1, Colors.outline).borderRadius(8).background("transparent")
      .css({ resize: "none", "field-sizing": "content", "line-height": "1.4", "font-size": Type.title.fontSize }).then(p.modifier),
    value: p.value,
    attrs: { "aria-label": p.label, placeholder: p.placeholder ?? p.label, autofocus: true, rows: 4 },
    on: { input: (e) => p.onValueChange(e.currentTarget.value) },
  });
};
