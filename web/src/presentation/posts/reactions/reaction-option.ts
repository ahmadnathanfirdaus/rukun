import { Animatable, DisposableEffect, Element, Modifier, Spring, remember, spring } from "compose-typescript";
import type { ReactionKind } from "rukun-contract";
import { stringResource } from "../../../resources/posts/strings.ts";
import { Tones } from "../../theme/theme.ts";
import { ReactionIcon } from "./reaction-icon.ts";

export const POP_SPRING = spring({ dampingRatio: 0.35, stiffness: Spring.StiffnessMediumLow });
/** A push instead of a jump to another size: with reduced motion nothing moves at all. Scale per second. */
export const POP_SPEED = 9;

/** Softer springs arrive later, so the icons rise one after another without waiting for each other. */
const riseSpring = (index: number) => spring({ dampingRatio: 0.6, stiffness: 900 - index * 90 });

/** One choice in the picker. */
export const ReactionOption = (kind: ReactionKind, index: number, isMine: boolean, onPick: (kind: ReactionKind) => void) => {
  const name = stringResource(`reaction_${kind}`);
  const rise = remember(() => new Animatable(0));
  DisposableEffect(rise, () => {
    void rise.animateTo(1, { animationSpec: riseSpring(index) });
    return () => rise.stop();
  });
  Element("button", {
    modifier: Modifier.size(40).padding(4).css({ border: "0", background: "none", cursor: "pointer" }).borderRadius("50%")
      .graphicsLayer(() => {
        const at = rise.value;
        return { translationY: (1 - at) * 14, scaleX: 0.5 + at / 2, scaleY: 0.5 + at / 2, alpha: Math.min(1, at * 1.5) };
      })
      .then(isMine ? Modifier.background(Tones.primarySoft) : undefined),
    attrs: { type: "button", "aria-label": name, title: name, "aria-pressed": String(isMine), "data-reaction": kind, tabindex: index === 0 ? 0 : -1 },
    on: { click: () => onPick(kind) },
  }, () => ReactionIcon(kind, { size: 32 }));
};
