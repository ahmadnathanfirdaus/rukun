import { Box, Icon, Modifier, flushSync, mutableStateOf, remember, rememberElementRef } from "compose-typescript";
import { ButtonGroup, DropdownMenu, DropdownMenuItem, Text } from "compose-typescript/ui";
import type { PersonCard } from "rukun-contract";
import type { FriendAction } from "../../domain/people/friendship.ts";
import { stringResource as common } from "../../resources/common/strings.ts";
import { stringResource } from "../../resources/people/strings.ts";
import { ActionButton } from "../shared/buttons.ts";
import { Icons } from "../shared/icons.ts";
import { messages } from "../shell/locals.ts";
import { Type } from "../theme/theme.ts";
import { FriendQuestion } from "./parts.ts";
import { onIntent } from "../shared/on-demand.ts";
import type { RelationshipStore } from "./relationship-store.ts";

export interface FriendControlsProps {
  /** Stretch over the full width, for cards. */
  fill?: boolean;
  /** Side of the button where the menu lines up. */
  menuAlign?: "start" | "end";
}

const LOOK = {
  none: { label: "friend_add", icon: Icons.plus, tone: "primary" },
  request_sent: { label: "friend_cancel", icon: Icons.close, tone: "neutral" },
  request_received: { label: "friend_accept", icon: Icons.check, tone: "primary" },
  friends: { label: "friend_friends", icon: Icons.check, tone: "neutral" },
} as const;

const preloadQuestion = onIntent(FriendQuestion.preload);

/** What cannot be taken back without the other person is asked about first. */
type Question = "unfriend" | "decline";
interface Asked {
  question: Question;
  isOpen: boolean;
  /** The server has not answered yet. */
  isPending: boolean;
}

/**
 * Buttons for one relationship. The main button is the same element in every state,
 * so keyboard focus stays where it was after pressing it.
 */
export const FriendControls = (person: PersonCard, store: RelationshipStore, p: FriendControlsProps = {}) => {
  const relationship = store.of(person);
  const menuOpen = remember(() => mutableStateOf(false));
  const asked = remember(() => mutableStateOf<Asked | null>(null));
  const main = rememberElementRef();
  const failed = common("action_failed");
  if (relationship === "self") return;

  const act = async (action: FriendAction) => {
    if (!(await store.change(person, action))) messages.show(failed);
  };
  const ask = (question: Question) => { asked.value = { question, isOpen: true, isPending: false }; };
  const confirm = async (question: Question) => {
    asked.value = { question, isOpen: true, isPending: true };
    await act(question);
    asked.value = { question, isOpen: false, isPending: false };
    flushSync();
    // The button that opened the question may be gone by now. A dialog on its way out can still hold the focus for a moment.
    const focused = document.activeElement;
    if (!focused || focused === document.body || focused.closest("[inert]")) main.current?.focus();
  };
  const press = {
    none: () => void act("add"),
    request_sent: () => void act("cancel"),
    request_received: () => void act("accept"),
    friends: () => {
      menuOpen.value = !menuOpen.value;
      void FriendQuestion.preload(); // what the menu leads to
    },
  }[relationship];
  const { label, icon, tone } = LOOK[relationship];
  const text = stringResource(label);
  const isFriend = relationship === "friends";
  const width = p.fill ? Modifier.fillMaxWidth() : Modifier;

  // Two buttons go below each other where large text leaves no room.
  const share = p.fill ? Modifier.css({ flex: "1 1 auto" }) : Modifier;
  ButtonGroup({ gap: 8, modifier: width }, () => {
    Box({ modifier: Modifier.position("relative").then(share) }, () => {
      const semantics = Modifier.ref(main).semantics(stringResource("action_for", text, person.name));
      ActionButton({
        label: text, icon, tone, onClick: press,
        modifier: width.then(isFriend ? semantics.attr("aria-haspopup", "menu").attr("aria-expanded", String(menuOpen.value)) : semantics),
      });
      DropdownMenu({
        expanded: isFriend && menuOpen.value, onDismissRequest: () => { menuOpen.value = false; },
        label: stringResource("action_for", text, person.name), align: p.menuAlign ?? "end",
      }, () => {
        DropdownMenuItem({ leadingIcon: () => Icon(Icons.close), onClick: () => { menuOpen.value = false; ask("unfriend"); } }, () => {
          Text(stringResource("friend_unfriend"), { style: Type.body });
        });
      });
    });
    if (relationship === "request_received") {
      const decline = stringResource("friend_decline");
      ActionButton({
        label: decline, onClick: () => ask("decline"),
        modifier: Modifier.semantics(stringResource("action_for", decline, person.name)).then(preloadQuestion).then(share),
      });
    }
    // Long lists have one of these per person, so it only comes along once it is needed.
    if (asked.value) {
      const { question, isOpen, isPending } = asked.value;
      FriendQuestion({
        question, name: person.name, isOpen, isPending,
        onConfirm: () => void confirm(question), onDismiss: () => { asked.value = { question, isOpen: false, isPending: false }; },
      });
    }
  });
};
