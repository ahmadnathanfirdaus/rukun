import { Element, Image, Modifier } from "compose-typescript";
import { Colors } from "compose-typescript/ui";
import { coverBand } from "./bands.ts";

/** Wide picture on top of a group or an event. */
export const PageCover = (src: string) => {
  Element("div", { modifier: coverBand }, () => {
    Image({
      src, contentDescription: "", width: 1200, height: 450, contentScale: "cover", priority: true,
      modifier: Modifier.fillMaxWidth().css({ height: "auto", "aspect-ratio": "1200 / 450", "max-height": "400px", "border-radius": "0 0 8px 8px" }).background(Colors.surfaceVariant),
    });
  });
};
