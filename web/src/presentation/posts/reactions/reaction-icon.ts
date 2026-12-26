import { Element, Modifier, key, type ModifierChain } from "compose-typescript";
import type { ReactionKind } from "rukun-contract";

type Shape = { d: string; fill?: string; stroke?: string; width?: number };

const INK = "#5a3a00", FACE = "#ffcd3c", WHITE = "#ffffff", TEAR = "#3f9bf0", HEART = "#e2364d";
const EYES = "M8.6 9.7v1.3M15.4 9.7v1.3";

/** Background color of the round icon, and the shapes on top of it. */
const DRAWINGS: Record<ReactionKind, { base: string; shapes: Shape[] }> = {
  like: {
    base: "#1668e3",
    shapes: [{ d: "M6.3 11.2h2.5v6.3H6.3zM9.9 17.2v-6l2.2-5c1.2 0 2 .8 2 1.9v2.2h2.9c.9 0 1.5.8 1.3 1.7l-.9 4c-.2.8-.8 1.2-1.5 1.2z", fill: WHITE }],
  },
  love: { base: HEART, shapes: [{ d: "M12 18S6 14.4 6 10.3A3.1 3.1 0 0 1 12 9a3.1 3.1 0 0 1 6 1.3C18 14.4 12 18 12 18z", fill: WHITE }] },
  care: {
    base: FACE,
    shapes: [
      { d: "M8.4 7.4v1.2M15.6 7.4v1.2M9.5 10.8c1.3 1.4 3.7 1.4 5 0", stroke: INK },
      { d: "M12 21s-4.8-2.7-4.8-6A2.5 2.5 0 0 1 12 14a2.5 2.5 0 0 1 4.8 1c0 3.3-4.8 6-4.8 6z", fill: HEART },
      { d: "M4.2 15.5c.8 1.7 2 2.7 3.6 3M19.8 15.5c-.8 1.7-2 2.7-3.6 3", stroke: "#e0a21b", width: 2.4 },
    ],
  },
  haha: {
    base: FACE,
    shapes: [
      { d: "M6.7 8.2l2.8 1.4-2.8 1.4M17.3 8.2l-2.8 1.4 2.8 1.4", stroke: INK },
      { d: "M6.8 13h10.4a5.2 5.2 0 0 1-10.4 0z", fill: INK },
      { d: "M9.2 17c1.6-1.3 4-1.3 5.6 0a5.2 5.2 0 0 1-5.6 0z", fill: HEART },
    ],
  },
  wow: {
    base: FACE,
    shapes: [
      { d: "M7.2 7.3c.6-.8 1.7-1 2.5-.6M16.8 7.3c-.6-.8-1.7-1-2.5-.6", stroke: INK, width: 1.3 },
      { d: EYES, stroke: INK, width: 2.2 },
      { d: "M12 13.3c1.5 0 2.4 1.2 2.4 2.7S13.5 18.8 12 18.8 9.6 17.5 9.6 16s.9-2.7 2.4-2.7z", fill: INK },
    ],
  },
  sad: {
    base: FACE,
    shapes: [
      { d: EYES, stroke: INK, width: 2 },
      { d: "M8.7 16.8c1.5-1.9 5.1-1.9 6.6 0", stroke: INK },
      { d: "M17 12.5s2 2.5 2 3.8a2 2 0 0 1-4 0c0-1.3 2-3.8 2-3.8z", fill: TEAR },
    ],
  },
  angry: {
    base: "#f0702e",
    shapes: [
      { d: "M6.8 9.2l3.4 1.5M17.2 9.2l-3.4 1.5", stroke: "#4a1500" },
      { d: "M9 12.2v.6M15 12.2v.6", stroke: "#4a1500", width: 2.2 },
      { d: "M9.2 17c1.3-1.4 4.3-1.4 5.6 0", stroke: "#4a1500" },
    ],
  },
};

/** Text in the color of a reaction, readable on light and dark cards. */
export const reactionColor = (kind: ReactionKind): string => {
  if (kind === "like") return "var(--ui-colors-primary)";
  if (kind === "love") return "light-dark(#c01f39, #ff8496)";
  if (kind === "angry") return "light-dark(#b0400e, #ff9d6b)";
  return "light-dark(#855900, #f6c945)";
};

/** Our own drawing of one reaction. Without a label it is decorative. */
export const ReactionIcon = (kind: ReactionKind, p: { size?: number; label?: string; modifier?: ModifierChain } = {}) => {
  const { base, shapes } = DRAWINGS[kind];
  const size = p.size ?? 18;
  Element("svg", {
    modifier: Modifier.css({ "flex-shrink": "0" }).then(p.modifier),
    attrs: { viewBox: "0 0 24 24", width: size, height: size, ...(p.label ? { role: "img", "aria-label": p.label } : { "aria-hidden": "true" }) },
  }, () => {
    Element("circle", { attrs: { cx: 12, cy: 12, r: 11, fill: base } });
    for (const s of shapes) {
      key(s.d, () => Element("path", {
        attrs: { d: s.d, fill: s.fill ?? "none", stroke: s.stroke, "stroke-width": s.width ?? 1.6, "stroke-linecap": "round", "stroke-linejoin": "round" },
      }));
    }
  });
};
