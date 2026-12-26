import { Modifier } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import { Type } from "../theme/theme.ts";

/** What is wrong with the whole attempt. */
export const ProblemText = (problem: string | null) => {
  if (problem) Text(problem, { as: "p", style: Type.body, color: Colors.error, modifier: Modifier.attr("role", "alert") });
};
