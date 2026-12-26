import {
  Animatable, Box, DisposableEffect, Element, Icon, Modifier, key, remember, rememberElementRef, rememberUpdatedState, type ElementRef,
} from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import type { ReactionKind } from "rukun-contract";
import { REACTION_KINDS } from "../../../domain/posts/reaction.ts";
import { stringResource } from "../../../resources/posts/strings.ts";
import { Icons } from "../../shared/icons.ts";
import { Tones, Type } from "../../theme/theme.ts";
import { barButton, textButton } from "../shared/look.ts";
import { PickerState } from "./picker-state.ts";
import { POP_SPEED, POP_SPRING, ReactionOption } from "./reaction-option.ts";
import { ReactionIcon, reactionColor } from "./reaction-icon.ts";
import "../posts.css";

export interface ReactionControlProps {
  mine: ReactionKind | null;
  /** null takes the reaction back. */
  onReact: (kind: ReactionKind | null) => void;
  /** "bar" under a post, "inline" under a comment. */
  look: "bar" | "inline";
  /** Moves the picker to the left on phones, for places that start further to the right. */
  shift?: number;
}

/** Like button with a picker for all reactions. A click likes, and a second click takes any reaction back. */
export const ReactionControl = (p: ReactionControlProps) => {
  const picker = remember(() => new PickerState());
  const wrapper = rememberElementRef();
  const button = rememberElementRef();
  const quiet = remember(() => ({ focus: false }));
  const pop = remember(() => new Animatable(1));
  const { mine } = p;
  const name = mine && stringResource(`reaction_${mine}`);

  DisposableEffect(true, () => () => picker.close());

  const react = (kind: ReactionKind | null) => {
    p.onReact(kind);
    if (kind) void pop.animateTo(1, { animationSpec: POP_SPRING, initialVelocity: POP_SPEED });
  };
  const pick = (kind: ReactionKind) => {
    react(kind);
    quiet.focus = true;
    button.current?.focus({ preventScroll: true });
    quiet.focus = false;
    picker.close();
  };
  const onKey = (e: KeyboardEvent) => {
    if (!picker.isOpen.value) return;
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      button.current?.focus();
      picker.close();
      return;
    }
    const options = [...wrapper.current!.querySelectorAll<HTMLElement>("[data-reaction]")];
    const at = options.indexOf(document.activeElement as HTMLElement);
    const next = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: -1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    options.at(next % options.length)?.focus();
  };

  Box({
    modifier: Modifier.position("relative").ref(wrapper).then(p.look === "bar" ? Modifier.weight(1) : undefined)
      .on("pointerenter", (e: PointerEvent) => { if (e.pointerType === "mouse") picker.hover(); })
      .on("pointerleave", (e: PointerEvent) => { if (e.pointerType === "mouse") picker.leave(); })
      .on("focusout", (e: FocusEvent) => { if (!wrapper.current?.contains(e.relatedTarget as Node | null)) picker.close(); })
      .on("keydown", onKey),
  }, () => {
    Element("button", {
      ref: button,
      modifier: (p.look === "bar" ? barButton : textButton)
        .css({ "user-select": "none", "-webkit-touch-callout": "none" }).color(mine ? reactionColor(mine) : Colors.muted),
      attrs: {
        type: "button", "aria-pressed": String(mine !== null), "aria-expanded": String(picker.isOpen.value),
        "aria-label": name ? stringResource("reaction_mine", name) : stringResource("reaction_like"),
      },
      on: {
        click: () => {
          if (picker.takeHold()) return;
          react(mine ? null : "like");
          picker.close();
        },
        focus: (e) => { if (!quiet.focus && e.currentTarget.matches(":focus-visible")) picker.open(); },
        pointerdown: (e) => { if (e.pointerType !== "mouse") picker.press(); },
        pointerup: (e) => { if (e.pointerType !== "mouse") picker.release(); },
        pointercancel: () => picker.release(),
        // Holding a finger would open the menu of the browser.
        contextmenu: (e) => { if (picker.isOpen.value) e.preventDefault(); },
      },
    }, () => {
      const popping = Modifier.graphicsLayer(() => ({ scaleX: pop.value, scaleY: pop.value }));
      if (p.look === "bar") {
        if (mine) key(mine, () => ReactionIcon(mine, { size: 20, modifier: popping }));
        else Icon(Icons.like, { size: 20 });
      }
      Text(name || stringResource("reaction_like"), {
        style: p.look === "bar" ? Type.strong : { ...Type.small, fontWeight: 600 }, modifier: p.look === "inline" ? popping : undefined,
      });
    });
    if (picker.isOpen.value) Picker(mine, pick, () => picker.close(), wrapper, p.shift ?? 0);
  });
};

const Picker = (mine: ReactionKind | null, onPick: (kind: ReactionKind) => void, onDismiss: () => void, wrapper: ElementRef, shift: number) => {
  const dismiss = rememberUpdatedState(onDismiss);
  Element("div", {
    modifier: Modifier.position("absolute", { bottom: "100%", left: -shift }).md((m) => m.css({ left: "0" })).zIndex(15)
      .css({ display: "flex", width: "max-content" }).padding(4).background(Colors.surface).border(1, Colors.outline).borderRadius(999)
      .shadow(Tones.popup),
    attrs: { role: "group", "aria-label": stringResource("reaction_choose") },
  }, () => {
    REACTION_KINDS.forEach((kind, i) => key(kind, () => ReactionOption(kind, i, kind === mine, onPick)));
  });
  // A finger outside does not always move the focus, so listen for it as well.
  DisposableEffect(true, () => {
    const onPointerDown = (e: PointerEvent) => {
      if (!wrapper.current?.contains(e.target as Node)) dismiss.value();
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  });
};
