import { Modifier } from "compose-typescript";
import { Select } from "compose-typescript/ui";
import type { Audience } from "rukun-contract";
import { AUDIENCES } from "../../../domain/posts/post-draft.ts";
import { stringResource as dialogString } from "../../../resources/posts/dialogs/strings.ts";
import { stringResource } from "../../../resources/posts/strings.ts";

export const AudienceSelect = (value: Audience, onChange: (audience: Audience) => void) => {
  Select({
    label: dialogString("audience_label"), hideLabel: true, value,
    onValueChange: (next) => onChange(next as Audience),
    options: AUDIENCES.map((audience) => ({ value: audience, label: stringResource(`audience_${audience}`) })),
    modifier: Modifier.widthIn({ max: 200 }),
  });
};
