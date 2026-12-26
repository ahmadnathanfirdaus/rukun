import { rememberViewModel, type PageMetaBuilder, type PageProps } from "compose-typescript";
import { listings } from "../../../di/communities.ts";
import { offers } from "../../../di/offers.ts";
import { getString } from "../../../resources/communities/marketplace/strings.ts";
import { ListingScreen } from "../../communities/marketplace/listing-screen.ts";
import { ListingViewModel } from "../../communities/marketplace/listing-view-model.ts";
import { rememberNavigate } from "../../communities/navigation.ts";
import { rememberNotify } from "../../communities/notices.ts";

export const meta: PageMetaBuilder = ({ locale }) => ({ title: `${getString(locale, "market_title")} | Rukun` });

const ListingPage = ({ params }: PageProps) => {
  const navigate = rememberNavigate();
  const notify = rememberNotify();
  ListingScreen(rememberViewModel(() => new ListingViewModel(listings, Number(params.id), notify, () => navigate("/marketplace?mine=1"))), offers);
};
export default ListingPage;
