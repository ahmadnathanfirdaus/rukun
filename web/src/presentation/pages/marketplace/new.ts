import { flushSync, rememberViewModel, type PageMetaBuilder } from "compose-typescript";
import { listings } from "../../../di/communities.ts";
import { createMediaUploads } from "../../../di/uploads.ts";
import { getString } from "../../../resources/communities/sell/strings.ts";
import { NewListingScreen } from "../../communities/marketplace/new-listing-screen.ts";
import { NewListingViewModel } from "../../communities/marketplace/new-listing-view-model.ts";
import { rememberNavigate } from "../../communities/navigation.ts";
import { rememberNotify } from "../../communities/notices.ts";
import { preparePhoto, savedPhotoQuality } from "../../shared/photo-quality.ts";

export const meta: PageMetaBuilder = ({ locale }) => ({ title: `${getString(locale, "sell_title")} | Rukun` });

const NewListingPage = () => {
  const navigate = rememberNavigate();
  const notify = rememberNotify();
  NewListingScreen(rememberViewModel(() => new NewListingViewModel({
    listings, uploads: createMediaUploads("listing"), prepare: preparePhoto, quality: savedPhotoQuality(), notify,
    onSaved: (listing) => {
      // First the form has to stop asking whether to leave.
      flushSync();
      navigate(`/marketplace/${listing.id}`);
    },
  })));
};
export default NewListingPage;
