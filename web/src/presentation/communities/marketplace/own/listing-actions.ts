import { Arrangement, Row } from "compose-typescript";
import type { ListingSummary } from "rukun-contract";
import { stringResource } from "../../../../resources/communities/own-listings/strings.ts";
import { Icons } from "../../../shared/icons.ts";
import { IconAction } from "../../icon-action.ts";
import type { OwnListingsViewModel } from "./own-listings-view-model.ts";

/** Buttons for one listing. Their names say which one, because the same buttons are in every row. */
export const ListingActions = (vm: OwnListingsViewModel, listing: ListingSummary) => {
  const { isSold, title } = listing;
  Row({ horizontalArrangement: Arrangement.spacedBy(8) }, () => {
    IconAction({
      label: stringResource(isSold ? "own_mark_available" : "own_mark_sold", title), icon: isSold ? Icons.store : Icons.check, size: 36,
      onClick: () => vm.setSold(listing, !isSold),
    });
    IconAction({ label: stringResource("own_delete", title), icon: Icons.trash, size: 36, onClick: () => vm.askToDelete(listing) });
  });
};
