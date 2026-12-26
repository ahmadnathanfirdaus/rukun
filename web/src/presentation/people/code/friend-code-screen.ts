import { Arrangement, Column, Element, LaunchedEffect, Modifier } from "compose-typescript";
import { Text } from "compose-typescript/ui";
import { stringResource } from "../../../resources/people/code/strings.ts";
import { Type } from "../../theme/theme.ts";
import { AddByCode } from "./add-by-code.ts";
import type { FriendCodeViewModel } from "./friend-code-view-model.ts";
import { OwnCode } from "./own-code.ts";

/** `given` is the code in the address, for people who scanned one with the camera of their phone. */
export const FriendCodeScreen = (vm: FriendCodeViewModel, given: string | null) => {
  LaunchedEffect(given, () => { if (given) vm.take(given); });
  Column({ modifier: Modifier.fillMaxWidth().padding({ horizontal: 8 }), verticalArrangement: Arrangement.spacedBy(6) }, () => {
    Text(stringResource("title"), { as: "h1", style: Type.page });
    Text(stringResource("intro"), { as: "p", style: Type.body, modifier: Modifier.widthIn({ max: 560 }) });
  });
  Element("div", { modifier: Modifier.fillMaxWidth().css({ display: "grid", "grid-template-columns": "minmax(0, 1fr)", gap: "16px", "align-items": "start" }).md((m) => m.css({ "grid-template-columns": "repeat(2, minmax(0, 1fr))" })) }, () => {
    // Whoever came with a code in the address is here to add somebody.
    if (given) AddByCode(vm);
    OwnCode(vm);
    if (!given) AddByCode(vm);
  });
};
