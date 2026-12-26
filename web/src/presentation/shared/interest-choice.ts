import { MultiSelect } from "compose-typescript/ui";
import type { Interest } from "rukun-contract";
import { INTERESTS, MAX_INTERESTS } from "../../domain/people/interests.ts";
import { stringResource } from "../../resources/people/interests/strings.ts";

export interface InterestChoiceProps {
  value: readonly Interest[];
  onValueChange: (interests: Interest[]) => void;
  error?: string | null;
  name?: string;
  onBlur?: () => void;
}
export const InterestChoice = (p: InterestChoiceProps) => {
  MultiSelect({
    ...p, label: stringResource("interests"), maxChosen: MAX_INTERESTS, supportingText: stringResource("interests_hint", MAX_INTERESTS),
    options: INTERESTS.map((id) => ({ id, label: stringResource(`interest_${id}`) })),
  });
};
