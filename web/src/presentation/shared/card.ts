import { Arrangement, Modifier, type Content, type ModifierChain } from "compose-typescript";
import { Card as FrameworkCard, Colors } from "compose-typescript/ui";
import { Tones } from "../theme/theme.ts";

/** White rounded surface that most content sits on. Pass padding(0) for edge-to-edge content. */
export const Card = (content: Content, modifier: ModifierChain = Modifier) => {
  FrameworkCard({
    color: Colors.surface, shape: 8, verticalArrangement: Arrangement.spacedBy(12), horizontalAlignment: "stretch",
    modifier: Modifier.fillMaxWidth().shadow(Tones.shadow).then(modifier),
  }, content);
};
