import { Alignment, Arrangement, Column, Modifier } from "compose-typescript";
import { CircularProgressIndicator } from "compose-typescript/ui";
import { stringResource } from "../../resources/shell/strings.ts";
import { LogoMark } from "./logo.ts";

export const ConnectingScreen = () => {
  Column({
    as: "main",
    modifier: Modifier.fillMaxScreen().padding(24).css({ "text-align": "center" }),
    horizontalAlignment: Alignment.CenterHorizontally,
    verticalArrangement: Arrangement.spacedBy(16, Arrangement.Center),
  }, () => {
    LogoMark(72);
    CircularProgressIndicator({ label: stringResource("connecting") });
  });
};
