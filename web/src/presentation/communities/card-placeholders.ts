import { Grid, Modifier, key, type Content, type GridProps } from "compose-typescript";
import { stringResource } from "../../resources/common/strings.ts";

const SHOWN = 6;

/** Cards without content, in the grid the real ones will get. */
export const CardPlaceholders = (p: { columns: GridProps["columns"]; gap: number }, placeholder: Content) => {
  Grid({ columns: p.columns, gap: p.gap, modifier: Modifier.attr("role", "status").semantics(stringResource("loading")) }, () => {
    for (let i = 0; i < SHOWN; i++) key(i, () => placeholder());
  });
};
