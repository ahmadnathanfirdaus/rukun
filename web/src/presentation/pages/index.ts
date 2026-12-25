import type { PageMetaBuilder, PageProps } from "compose-typescript";
import { homeState, postServices } from "../../di/posts.ts";
import { getString } from "../../resources/posts/strings.ts";
import { rememberFeed } from "../posts/feed/remember-feed.ts";
import { HomeScreen } from "../posts/home/home-screen.ts";

export const meta: PageMetaBuilder = ({ locale }) => ({ title: `${getString(locale, "home_title")} | Rukun` });

const HomePage = (_p: PageProps) => {
  const feed = rememberFeed((resume) => homeState(resume).feed, { outlivesPage: true });
  HomeScreen(feed, homeState().stories, postServices);
};
export default HomePage;
