import { Box, Icon, Modifier, mutableStateOf, remember, widgetCss, type Content } from "compose-typescript";
import {
  Colors, DropdownMenu, DropdownMenuItem, SwipeToDismissBox, Text, rememberSwipeToDismissState, type SwipeToDismissState,
} from "compose-typescript/ui";
import { RoundButton } from "../shared/buttons.ts";
import { Icons } from "../shared/icons.ts";
import { Type } from "../theme/theme.ts";

export interface RowAction {
  label: string;
  icon: string | string[];
  onClick: () => void;
}
export interface SwipeRowProps {
  /** Name of the button with the same actions, for the mouse, the keyboard, and screen readers. */
  menuLabel: string;
  /** Swiping towards the end of the line. The row stays. */
  keep?: RowAction;
  /** Swiping towards the start. The row goes. */
  remove: RowAction;
}

const side = Modifier.fillMaxSize().padding({ horizontal: 24 }).css({ display: "flex", "align-items": "center" });
/** The button comes up with the mouse over the row, with the focus, and while its menu is open. */
const shown = { "--row-menu": "1", "--row-menu-events": "auto" };
// Not everyone can swipe, and without a mouse nothing would tell that there is a menu. So on phones it has room of its own.
const useRowMenuCss = widgetCss("row-menu", [
  "@media (hover:none){[data-row-menu]{--row-menu:1;--row-menu-events:auto;padding-inline-end:44px}[data-row-menu-place]{right:-44px!important}[data-row-menu] [data-row-menu-button]{border-color:transparent!important;background:none!important;box-shadow:none!important}}",
]);
const row = Modifier.position("relative").attr("data-row-menu", "").hover((m) => m.css(shown));
const button = Modifier.position("absolute", { top: 0, bottom: 0, right: 8 }).css({ margin: "auto 0", opacity: "var(--row-menu, 0)", "pointer-events": "var(--row-menu-events, none)" })
  .focus((m) => m.css({ opacity: "1" })).border(1, Colors.outline);

/** A row of a list that can be swiped to both sides. */
export const SwipeRow = ({ menuLabel, keep, remove }: SwipeRowProps, content: Content) => {
  useRowMenuCss();
  const state = rememberSwipeToDismissState();
  SwipeToDismissBox({
    state, actions: null,
    startToEnd: keep && {
      label: keep.label, removes: false, onDismiss: keep.onClick,
      background: ({ isPastThreshold }) => Below(keep, side.background(Colors.primary).color(Colors.onPrimary), isPastThreshold),
    },
    endToStart: {
      label: remove.label, onDismiss: remove.onClick,
      background: ({ isPastThreshold }) => Below(remove, side.css({ "justify-content": "flex-end" }).background(Colors.secondary).color(Colors.onSecondary), isPastThreshold),
    },
  }, () => {
    Box({ modifier: row.fillMaxWidth() }, () => {
      content();
      RowMenu({ label: menuLabel, keep, remove, state });
    });
  });
};

const Below = ({ icon }: RowAction, look: typeof side, isFar: boolean) => {
  Box({ modifier: look.alpha(isFar ? 1 : 0.6) }, () => Icon(icon, { size: 24 }));
};

const RowMenu = (p: { label: string; keep?: RowAction; remove: RowAction; state: SwipeToDismissState }) => {
  const { label, keep, remove, state } = p;
  const isOpen = remember(() => mutableStateOf(false));
  const close = () => { isOpen.value = false; };
  const Item = ({ icon, label: text }: RowAction, onClick: () => void) =>
    DropdownMenuItem({ onClick: () => { close(); onClick(); }, leadingIcon: () => Icon(icon) }, () => Text(text, { style: Type.body }));

  Box({ modifier: Modifier.attr("data-row-menu-place", "").position("absolute", { top: 0, bottom: 0, right: 0 }).width(40).css({ "pointer-events": "none" }).then(isOpen.value ? Modifier.css(shown) : undefined) }, () => {
    RoundButton({
      label, icon: Icons.more, size: 32, onClick: () => { isOpen.value = !isOpen.value; },
      modifier: button.attr("data-row-menu-button", "").attr("aria-haspopup", "menu").attr("aria-expanded", String(isOpen.value)),
    });
    DropdownMenu({ expanded: isOpen.value, onDismissRequest: close, label, align: "end" }, () => {
      if (keep) Item(keep, keep.onClick);
      Item(remove, () => void state.dismiss("endToStart"));
    });
  });
};
