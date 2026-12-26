import {
  Alignment, Arrangement, Column, Element, Modifier, Row, keepFocusInside, key, mutableStateOf, remember, rememberLocale,
} from "compose-typescript";
import { AlertDialog, Badge, Colors, Text } from "compose-typescript/ui";
import type { GroupMember } from "rukun-contract";
import { stringResource as commonString } from "../../../resources/common/strings.ts";
import { stringResource } from "../../../resources/communities/groups/strings.ts";
import { AvatarLink, PersonLink } from "../../shared/avatar.ts";
import { ActionButton } from "../../shared/buttons.ts";
import { Card } from "../../shared/card.ts";
import { ErrorNotice, RowSkeletons } from "../../shared/states.ts";
import { Tones, Type } from "../../theme/theme.ts";
import { narrowCard } from "../bands.ts";
import { formatDay } from "../dates.ts";
import type { GroupViewModel } from "./group-view-model.ts";

/** People waiting to enter a private group. Only shown to its admins. */
export const JoinRequests = (vm: GroupViewModel) => {
  const requests = vm.requests.value;
  const state = requests?.state.value;
  const declining = remember(() => mutableStateOf<GroupMember | null>(null));
  Card(() => {
    Row({ verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(8) }, () => {
      Text(stringResource("group_requests"), { as: "h2", style: Type.title });
      if (state?.status === "success") Badge({ count: state.data.length, color: Tones.badge, contentColor: "#fff" });
    });
    if (!state || state.status === "loading") return RowSkeletons(2);
    if (state.status === "error") return ErrorNotice(() => requests!.refresh());
    if (!state.data.length) return Text(stringResource("group_requests_empty"), { as: "p", style: Type.body, color: Colors.muted });
    Element("ul", { modifier: Modifier.fillMaxWidth().css({ display: "grid", gap: "12px" }) }, () => {
      for (const request of state.data) key(request.person.id, () => Element("li", {}, () => RequestRow(vm, request, () => { declining.value = request; })));
    });
  }, narrowCard.then(keepFocusInside()));
  const chosen = declining.value;
  AlertDialog({
    open: chosen !== null, destructive: true,
    title: stringResource("group_decline_title", chosen?.person.name ?? ""), text: stringResource("group_decline_body"),
    confirmLabel: stringResource("group_decline"), dismissLabel: commonString("cancel"),
    onDismissRequest: () => { declining.value = null; },
    onConfirm: () => {
      declining.value = null;
      if (chosen) vm.decline(chosen);
    },
  });
};

const RequestRow = (vm: GroupViewModel, request: GroupMember, onDecline: () => void) => {
  const locale = rememberLocale();
  const { person } = request;
  Row({ wrap: true, verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(12) }, () => {
    AvatarLink(person, { size: 48, showOnline: true });
    Column({ modifier: Modifier.css({ flex: "1 1 140px", "min-width": "0" }) }, () => {
      PersonLink(person);
      Text(stringResource("group_request_sent", formatDay(request.joinedAt, locale)), { style: Type.small, color: Colors.muted });
    });
    Row({ horizontalArrangement: Arrangement.spacedBy(8) }, () => {
      ActionButton({
        label: stringResource("group_approve"), tone: "primary", onClick: () => vm.approve(request),
        modifier: Modifier.semantics(stringResource("group_approve_person", person.name)),
      });
      ActionButton({
        label: stringResource("group_decline"), onClick: onDecline,
        modifier: Modifier.semantics(stringResource("group_decline_person", person.name)),
      });
    });
  });
};
