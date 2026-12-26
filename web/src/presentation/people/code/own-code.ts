import { Alignment, Arrangement, Column, Modifier, Row, mutableStateOf, remember } from "compose-typescript";
import { rememberShare } from "compose-typescript/device";
import { QrCode, downloadQrCode } from "compose-typescript/qr";
import { AlertDialog, Colors, Skeleton, Text } from "compose-typescript/ui";
import { codeAddress, spacedCode } from "../../../domain/people/friend-code.ts";
import { stringResource as common } from "../../../resources/common/strings.ts";
import { stringResource } from "../../../resources/people/code/strings.ts";
import { ActionButton } from "../../shared/buttons.ts";
import { Card } from "../../shared/card.ts";
import { Icons } from "../../shared/icons.ts";
import { ErrorNotice } from "../../shared/states.ts";
import { messages, rememberMe } from "../../shell/locals.ts";
import { Type } from "../../theme/theme.ts";
import type { FriendCodeViewModel } from "./friend-code-view-model.ts";

const SIZE = 232;

export const OwnCode = (vm: FriendCodeViewModel) => {
  const code = vm.own.value;
  Card(() => {
    Text(stringResource("own_title"), { as: "h2", style: Type.title });
    if (vm.hasFailed.value) return ErrorNotice(() => vm.load());
    Column({ modifier: Modifier.fillMaxWidth(), horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.spacedBy(12) }, () => {
      if (code) Picture(code);
      else Skeleton({ width: SIZE, height: SIZE });
      Text(code ? spacedCode(code) : " ", { fontSize: "1.5rem", fontWeight: 700, modifier: Modifier.css({ "letter-spacing": "0.08em", "font-variant-numeric": "tabular-nums" }) });
      Text(stringResource("own_hint"), { as: "p", style: Type.small, color: Colors.muted, textAlign: "center" });
    });
    if (code) Actions(vm, code);
  });
};

const Picture = (code: string) => {
  QrCode({ text: codeAddress(location.origin, code), contentDescription: stringResource("own_picture", rememberMe().name), modifier: Modifier.width(SIZE).borderRadius(8) });
};

const Actions = (vm: FriendCodeViewModel, code: string) => {
  const isAsking = remember(() => mutableStateOf(false));
  const sharing = rememberShare();
  const words = { title: stringResource("share_title"), copied: stringResource("copied"), failed: common("action_failed"), renewed: stringResource("renewed") };
  const address = codeAddress(location.origin, code);

  const share = async () => {
    const result = await sharing.share({ title: words.title, url: address });
    if (result === "copied") messages.show(words.copied);
    else if (result === "failed") messages.show(words.failed);
  };
  const renew = async () => {
    const isDone = await vm.renew();
    isAsking.value = false;
    messages.show(isDone ? words.renewed : words.failed);
  };
  Row({ wrap: true, modifier: Modifier.fillMaxWidth(), horizontalArrangement: Arrangement.spacedBy(8, Arrangement.Center) }, () => {
    ActionButton({ label: stringResource("share"), icon: Icons.share, tone: "primary", onClick: () => void share() });
    ActionButton({ label: stringResource("download"), onClick: () => void downloadQrCode({ text: address, type: "png", fileName: "rukun" }) });
    ActionButton({ label: stringResource("renew"), onClick: () => { isAsking.value = true; } });
  });
  AlertDialog({
    open: isAsking.value, title: stringResource("renew_title"), text: stringResource("renew_body"), pending: vm.isRenewing.value,
    confirmLabel: stringResource("renew"), dismissLabel: common("cancel"), onConfirm: () => void renew(), onDismissRequest: () => { isAsking.value = false; },
  });
};
