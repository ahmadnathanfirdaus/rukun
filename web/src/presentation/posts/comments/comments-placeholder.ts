import { Modifier, Column, rememberDelayedVisible } from "compose-typescript";
import { RowSkeletons } from "../../shared/states.ts";

/** While the code of the comments is on its way. */
export const CommentsPlaceholder = () => {
  Column({ modifier: Modifier.fillMaxWidth().heightIn({ min: 56 }).padding({ horizontal: 16, bottom: 16 }) }, () => {
    if (rememberDelayedVisible(true).value) RowSkeletons(2);
  });
};
