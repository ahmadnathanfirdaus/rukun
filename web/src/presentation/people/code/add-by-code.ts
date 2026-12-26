import { Alignment, AnimatedVisibility, Arrangement, Column, Modifier, Row, expandVertically, fadeIn, fadeOut, mutableStateOf, remember, shrinkVertically } from "compose-typescript";
import { rememberHaptics } from "compose-typescript/device";
import { rememberQrScanner } from "compose-typescript/qr";
import { Colors, OtpField, Text } from "compose-typescript/ui";
import { QrScannerDialog } from "compose-typescript/ui/qr";
import type { PersonCard } from "rukun-contract";
import { CODE_LENGTH } from "../../../domain/people/friend-code.ts";
import { stringResource } from "../../../resources/people/code/strings.ts";
import { Avatar, PersonLink } from "../../shared/avatar.ts";
import { ActionButton } from "../../shared/buttons.ts";
import { Card } from "../../shared/card.ts";
import { Icons } from "../../shared/icons.ts";
import { Type } from "../../theme/theme.ts";
import { FriendButton } from "../friend-button.ts";
import { MutualFriends } from "../mutual-friends.ts";
import type { FriendCodeViewModel } from "./friend-code-view-model.ts";
import { rememberScannerLabels } from "./scanner-labels.ts";

const PROBLEMS = { unknown: "find_unknown", too_many: "find_too_many", failed: "find_failed", not_ours: "find_not_ours" } as const;

export const AddByCode = (vm: FriendCodeViewModel) => {
  const lookup = vm.lookup.value;
  const problem = lookup.status in PROBLEMS ? stringResource(PROBLEMS[lookup.status as keyof typeof PROBLEMS]) : null;
  Card(() => {
    Text(stringResource("add_title"), { as: "h2", style: Type.title });
    ScanButton((text) => vm.take(text));
    OtpField({
      label: stringResource("add_label"), supportingText: stringResource("add_hint"), length: CODE_LENGTH, groups: [4, 4], accepts: "letters", autocomplete: "off",
      value: vm.typed.value, onValueChange: (text) => vm.type(text), onComplete: (text) => vm.find(text), error: problem,
    });
    if (lookup.status === "failed") ActionButton({ label: stringResource("find_again"), onClick: () => vm.find(vm.typed.value) });
    Column({ modifier: Modifier.fillMaxWidth().attr("role", "status") }, () => {
      if (lookup.status === "looking") Text(stringResource("looking"), { style: Type.body, color: Colors.muted });
      AnimatedVisibility(lookup.status === "found", () => {
        if (lookup.status === "found") Found(lookup.person);
      }, { enter: expandVertically().plus(fadeIn()), exit: shrinkVertically().plus(fadeOut()), modifier: Modifier.fillMaxWidth() });
    });
  });
};

const Found = (person: PersonCard) => {
  Row({
    wrap: true, verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(12),
    modifier: Modifier.fillMaxWidth().padding(12).borderRadius(8).background(Colors.surfaceVariant),
  }, () => {
    Avatar(person, { size: 56 });
    Column({ modifier: Modifier.css({ flex: "1 1 140px", "min-width": "0" }), verticalArrangement: Arrangement.spacedBy(4) }, () => {
      PersonLink(person);
      if (person.relationship === "self") Text(stringResource("find_self"), { style: Type.small });
      else MutualFriends(person);
    });
    FriendButton(person);
  });
};

const ScanButton = (onText: (text: string) => void) => {
  const isOpen = remember(() => mutableStateOf(false));
  const haptics = rememberHaptics();
  const scanner = rememberQrScanner({
    onScan: ({ text }) => {
      isOpen.value = false;
      haptics.perform("success");
      onText(text);
    },
  });
  ActionButton({ label: stringResource("scan"), icon: Icons.qr, tone: "soft", onClick: () => { isOpen.value = true; }, modifier: Modifier.fillMaxWidth() });
  QrScannerDialog({ open: isOpen.value, onDismissRequest: () => { isOpen.value = false; }, scanner, haptics: false, labels: rememberScannerLabels() });
};
