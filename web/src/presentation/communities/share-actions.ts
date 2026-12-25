import { Arrangement, LocalRouter, Row } from "compose-typescript";
import { rememberClipboard, rememberShare } from "compose-typescript/device";
import { stringResource } from "../../resources/communities/strings.ts";
import { ActionButton } from "../shared/buttons.ts";
import { Icons } from "../shared/icons.ts";
import { rememberNotify } from "./notices.ts";

/** Sends the address of a page to someone, or copies it. Sharing copies as well where the browser has no share sheet. */
export const ShareActions = (p: { title: string; path: string }) => {
  const router = LocalRouter.current;
  const sharing = rememberShare();
  const clipboard = rememberClipboard();
  const notify = rememberNotify();
  const address = () => new URL(router.href(p.path), location.href).href;

  const share = async () => {
    const result = await sharing.share({ title: p.title, url: address() });
    if (result === "copied") notify("address_copied");
    else if (result === "failed") notify("action_failed");
  };
  const copy = async () => notify((await clipboard.writeText(address())) ? "address_copied" : "action_failed");

  Row({ wrap: true, horizontalArrangement: Arrangement.spacedBy(8) }, () => {
    ActionButton({ label: stringResource("share"), icon: Icons.share, onClick: () => void share() });
    ActionButton({ label: stringResource("copy_address"), onClick: () => void copy() });
  });
};
