import { Element } from "compose-typescript";
import { Colors } from "compose-typescript/ui";

/** The "R" mark in a circle. */
export const LogoMark = (size: number) => {
  Element("svg", { attrs: { viewBox: "0 0 32 32", width: size, height: size, "aria-hidden": "true" } }, () => {
    Element("circle", { attrs: { cx: 16, cy: 16, r: 16, fill: Colors.primary } });
    Element("path", {
      attrs: { d: "M10 24V9h7.5a5 5 0 0 1 1.7 9.7L23.5 24h-5l-3.7-5H14v5zm4-8.5h3a1.5 1.5 0 0 0 0-3h-3z", fill: Colors.onPrimary },
    });
  });
};
