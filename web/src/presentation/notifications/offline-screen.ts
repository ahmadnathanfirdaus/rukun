import { Alignment, Arrangement, Column, DisposableEffect, Modifier, mutableStateOf, remember, rememberUpdatedState } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import { stringResource as commonString } from "../../resources/common/strings.ts";
import { stringResource } from "../../resources/header/strings.ts";
import { ActionButton } from "../shared/buttons.ts";
import { LogoMark } from "../shell/logo.ts";
import { Type } from "../theme/theme.ts";

/**
 * Instead of the app when it starts without reaching the server. An installed app opens without a connection too, so
 * this tells which of the two is missing, and goes on by itself once the connection is back.
 */
export const OfflineScreen = (retry: () => void) => {
  const isOnline = remember(() => mutableStateOf(true));
  const latest = rememberUpdatedState(retry);
  DisposableEffect(true, () => {
    const controller = new AbortController();
    const { signal } = controller;
    isOnline.value = navigator.onLine !== false;
    addEventListener("offline", () => { isOnline.value = false; }, { signal });
    addEventListener("online", () => {
      isOnline.value = true;
      latest.value();
    }, { signal });
    return () => controller.abort();
  });
  const reason = isOnline.value ? "unreachable" : "offline";
  Column({
    as: "main", modifier: Modifier.fillMaxScreen().padding(24).css({ "text-align": "center" }).attr("aria-live", "polite"),
    horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.spacedBy(16, Arrangement.Center),
  }, () => {
    LogoMark(56);
    Text(stringResource(`${reason}_title`), { as: "h1", style: Type.page });
    Text(stringResource(`${reason}_body`), { as: "p", style: Type.body, color: Colors.muted });
    ActionButton({ label: commonString("retry"), tone: "primary", onClick: retry });
  });
};
